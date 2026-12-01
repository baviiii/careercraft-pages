/**
 * The words in LinkedIn's "Save to PDF" file, read in the browser: the file
 * itself goes nowhere. LinkedIn writes that PDF as text, so pdf.js reads it a
 * line at a time; a scanned or image-only PDF has no words, and comes back
 * empty. Loaded only when someone picks a file (LinkedInPage imports it then).
 */
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?worker&url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

/** A long profile runs to four or five pages; more than this isn't LinkedIn's file. */
const MAX_PAGES = 10;

export async function pdfText(file: File): Promise<string> {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines: string[] = [];
  for (let i = 1; i <= Math.min(pdf.numPages, MAX_PAGES); i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let line = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        lines.push(line);
        line = "";
      }
    }
    if (line) lines.push(line);
  }
  return lines
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !/^Page \d+ of \d+$/i.test(l))
    .join("\n");
}
