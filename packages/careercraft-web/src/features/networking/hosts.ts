/**
 * Who's behind a link: the event site it's on (Meetup, Eventbrite…), its
 * address, and names cut from page titles. The marks drawn from these are in
 * marks.tsx.
 */

export type Tone = "cobalt" | "sage" | "wheat" | "clay" | "slate";

const PLATFORMS: Array<[RegExp, string]> = [
  [/(^|\.)meetup\.com$/, "Meetup"],
  [/(^|\.)eventbrite\.[a-z.]+$/, "Eventbrite"],
  [/(^|\.)humanitix\.com$/, "Humanitix"],
  [/(^|\.)trybooking\.com$/, "TryBooking"],
  [/(^|\.)(lu\.ma|luma\.com)$/, "Luma"],
  [/(^|\.)eventfinda\.com\.au$/, "Eventfinda"],
  [/(^|\.)dev\.events$/, "dev.events"],
];

/** "www.ssw.com.au" → "ssw.com.au". */
export const bare = (site: string) => site.replace(/^www\./, "");

/** "www.meetup.com" → "Meetup"; a site that isn't an event site → null. */
export function platformOf(site: string): string | null {
  const host = bare(site).toLowerCase();
  return PLATFORMS.find(([re]) => re.test(host))?.[1] ?? null;
}

/** A link's site, for its icon: "https://www.meetup.com/find/…" → "www.meetup.com". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** A page title cut to its name: "Full Stackers: Full Stack Development, Sydney" → "Full Stackers". */
export function nameOf(title: string): string {
  const cut = (title.split(/\s+[|·–—-]\s+|:\s+/)[0] ?? "").replace(/\s*\([^)]*\)/g, "").trim();
  return cut.length >= 3 ? cut : title;
}

/** What the title says after the name, when it's more than a place in brackets: "Full Stack Development, Sydney". */
export function restOf(title: string, name: string): string {
  if (!title.startsWith(name)) return "";
  const rest = title.slice(name.length).replace(/^[\s|·–—:-]+/, "").trim();
  return /^\(.*\)$/.test(rest) ? "" : rest;
}

const TONES: Tone[] = ["wheat", "sage", "cobalt", "clay", "slate"];

/** The same tone for the same name, every time. */
export function toneOf(name: string): Tone {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length]!;
}
