import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore Vite worker import with query param
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&url';
import mammoth from 'mammoth';
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/client';

import {
  type AIResumeData,
  mapEdgeParsedToAIResumeData,
  parseFailureMessage,
  parseResumeTextWithAI,
  readFunctionsError,
} from './resumeParseApi';

// Text parsing lives in resumeParseApi.ts; re-exported so existing imports keep working.
export { formatResumeDataAsText } from './resumeParseApi';
export { parseResumeTextWithAI };
export type { AIResumeData };

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorkerSrc as unknown as string;

const MAX_VISION_PAGES = 2;
const PDF_RENDER_SCALE = 1.5;
/** Pages read on the text path. parse-resume reads the first 15,000 characters anyway. */
const MAX_TEXT_PAGES = 4;
/** Less text than this and the PDF is a scan or a picture, with nothing to read. */
const MIN_PDF_TEXT_CHARS = 200;

/** A photo, or a PDF with no text in it: only the vision path reads those, and it needs an account. */
export class NeedsVisionError extends Error {
  constructor() {
    super("This file is a photo or a scan, so it has no text to read.");
    this.name = "NeedsVisionError";
  }
}

/** The text a PDF carries, page by page, in the order it was written. */
async function extractPdfText(file: File): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= Math.min(pdf.numPages, MAX_TEXT_PAGES); i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    pages.push(
      content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "")).join(""),
    );
  }
  return pages
    .join("\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Single entry point for resume extraction.
 * TXT/DOCX → text path. PDF/images → page images, read by the model on the server (parse-resume).
 * `textOnly` (guests, who can't use the vision path): a PDF's own text goes the text path,
 * and a photo or scan throws NeedsVisionError.
 */
export async function extractResumeFromFile(
  file: File,
  onProgress?: (progress: number) => void,
  opts: { textOnly?: boolean } = {},
): Promise<AIResumeData> {
  const isTxt =
    file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');
  if (isTxt) {
    const rawText = await file.text();
    if (!rawText.trim()) throw new Error('Text file is empty.');
    return parseResumeTextWithAI(rawText, file.name, 'text/plain');
  }

  const isDocx =
    file.type === 'application/msword' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.name.endsWith('.docx') ||
    file.name.endsWith('.doc');

  if (isDocx) {
    if (onProgress) onProgress(25);
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const rawText = result.value?.trim();
    if (!rawText) throw new Error('Could not extract text from this document.');
    if (onProgress) onProgress(50);
    return parseResumeTextWithAI(rawText, file.name, file.type);
  }

  if (opts.textOnly) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      throw new NeedsVisionError();
    }
    if (onProgress) onProgress(25);
    const rawText = await extractPdfText(file);
    if (rawText.length < MIN_PDF_TEXT_CHARS) throw new NeedsVisionError();
    if (onProgress) onProgress(50);
    return parseResumeTextWithAI(rawText, file.name, "application/pdf");
  }

  return parseResumeWithAI(file, onProgress);
}

/** Render PDF pages to JPEG data URLs for multimodal vision parsing on the server. */
async function renderPdfPageImages(file: File, maxPages = MAX_VISION_PAGES): Promise<string[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const images: string[] = [];

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: PDF_RENDER_SCALE });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not render PDF page');

    await page.render({ canvasContext: ctx, viewport }).promise;
    images.push(canvas.toDataURL('image/jpeg', 0.88));
  }

  return images;
}

function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

async function getResumeParseAuthHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Authentication required. Please sign in to parse resumes.');
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

async function invokeParseResumeVision(
  file: File,
  pageImages: string[],
  onProgress?: (progress: number) => void,
): Promise<AIResumeData> {
  if (onProgress) onProgress(40);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileName', file.name);
  if (pageImages.length > 0) {
    formData.append('pageImages', JSON.stringify(pageImages));
  }

  const headers = await getResumeParseAuthHeaders();
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/parse-resume`, {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch {
    throw new Error("Couldn't reach Faircopy. Check your connection and try again.");
  }

  if (!response.ok) {
    const errorText = await response.text();
    // Only parse-resume's own JSON is ever shown. A plain-text or HTML page
    // (from the gateway in front of it, say) is logged, never displayed.
    let errorData: { error?: string } = {};
    try {
      errorData = JSON.parse(errorText);
    } catch {
      console.error('[parse-resume] non-JSON error', response.status, errorText.slice(0, 300));
    }
    throw new Error(parseFailureMessage('file', response.status, errorData));
  }

  const data = await response.json();
  if (onProgress) onProgress(90);

  if (!data.success || !data.parsed) {
    throw new Error(parseFailureMessage('file', undefined, data));
  }

  console.log(`✅ Resume parsed via ${data.extractionRoute ?? 'vision'}`);
  return mapEdgeParsedToAIResumeData(data.parsed);
}

/** PDF + images: render pages and send them to parse-resume, where the model reads them. */
export async function parseResumeWithAI(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<AIResumeData> {
  if (onProgress) onProgress(10);

  const supportedTypes = [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
  ];

  if (!supportedTypes.includes(file.type) && !isImageFile(file)) {
    throw new Error('Unsupported file type. Please upload PDF or image files.');
  }

  if (onProgress) onProgress(20);

  let pageImages: string[] = [];
  if (file.type === 'application/pdf') {
    if (onProgress) onProgress(30);
    pageImages = await renderPdfPageImages(file);
  }

  const result = await invokeParseResumeVision(file, pageImages, onProgress);
  if (onProgress) onProgress(100);
  return result;
}
