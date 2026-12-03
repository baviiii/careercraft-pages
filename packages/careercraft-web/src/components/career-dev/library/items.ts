/**
 * Learning → Resources as a small library: everything in a kit becomes an
 * item on one bookcase, and this file says how each one stands there.
 *
 * Its shape says what it is (a book, a printed web page, a course binder, a
 * practice workbook, a reference volume, an Australian booklet), its
 * thickness how long it takes, its shelf when it's for (Now, Next, Later), and
 * coloured stickers which of the learner's gaps it helps with. Nothing here
 * is invented: every item is a pick or a checked shelf item from the coach,
 * and the spine label is a real Dewey number from Open Library, or none.
 */
import type { KitCost, KitPick, KitWhen, ResourceKit, ShelfItem } from "@/lib/careerCoach";

export type SpineKind = "book" | "guide" | "course" | "practice" | "docs" | "australian";
export type Status = "saved" | "in_progress" | "completed";

/** Gap sticker colours, gap 1 first. */
const GAP_COLORS = ["#E0644B", "#D9962B", "#3F67D6"];
export const gapColor = (gap: number) => GAP_COLORS[(gap - 1) % GAP_COLORS.length]!;

export const KIND_LABEL: Record<SpineKind, string> = {
  book: "Book",
  guide: "Web page",
  course: "Course",
  practice: "Practice",
  docs: "Reference",
  australian: "Australian",
};

/** What Fay calls each shape: "the mint printout". */
const NOUN: Record<SpineKind, string> = {
  book: "book",
  guide: "printout",
  course: "binder",
  practice: "workbook",
  docs: "reference",
  australian: "booklet",
};

export const WHEN_LABEL: Record<KitWhen, string> = { now: "Now", next: "Next", later: "Later" };

export function costLabel(cost: KitCost | undefined, kind: SpineKind): string | null {
  if (!cost) return null;
  if (cost === "paid") return kind === "book" ? "Paid, or borrow it" : "Paid";
  return { free: "Free", "free-tier": "Free tier", "through-work": "Through work or uni" }[cost];
}

export interface SpineLook {
  /** Thickness (longer takes thicker) and height, in px. */
  w: number;
  h: number;
  color: string;
  colorName: string;
  /** Dark lettering, on a pale spine. */
  dark: boolean;
  /** The words on the spine. */
  text: string;
  /** The label at the foot: a book's call number, or what it is. */
  label: string[];
}

export interface LibItem {
  /** The link as the learner's list keys it. */
  id: string;
  url: string;
  title: string;
  /** Who it's by: a book's authors, the site, or who runs it. */
  by: string;
  kind: SpineKind;
  when: KitWhen;
  why: string;
  get?: string;
  effort?: string;
  cost?: KitCost;
  use?: string;
  /** A tip the coach took from this page. */
  tip?: string;
  /** A search pick's date, when the search gave one. */
  publishedDate?: string;
  /** The gaps (from 1) it helps with: its stickers. */
  gaps: number[];
  /** On the gaps card: the gap (from 1) it's the pick for. */
  gapPick?: number;
  /** The skill finishing it counts towards. */
  skill?: string;
  /** How it was checked, said on its page. */
  checked: string;
  book?: ShelfItem["book"];
  look: SpineLook;
}

/** The same link with or without a trailing slash or #anchor, as the coach compares them. */
export function linkKey(url: string): string {
  return url.trim().replace(/#.*$/, "").replace(/\/+$/, "");
}

/** An http(s) address with a host: what the page links to. Anything else (even "https://") isn't. */
export function isWebLink(url: unknown): url is string {
  if (typeof url !== "string") return false;
  try {
    const u = new URL(url.trim());
    return (u.protocol === "https:" || u.protocol === "http:") && Boolean(u.hostname);
  } catch {
    return false;
  }
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/* ── Looks ─────────────────────────────────────────────────────────────────── */

type Swatch = [color: string, name: string, dark?: boolean];

const SWATCHES: Record<SpineKind, Swatch[]> = {
  // Paper for printouts, cloth for books, plastic for binders.
  // The first three are the gaps card's picks, one per gap; other printouts take the rest.
  guide: [["#F6E3A8", "yellow", true], ["#C9EEDF", "mint", true], ["#CBD8F6", "blue", true], ["#F4D3CF", "pink", true], ["#E4DAF3", "lilac", true], ["#F3E1C7", "peach", true]],
  book: [["#2D6E73", "teal"], ["#9C3424", "red"], ["#4A4F7A", "indigo"], ["#2F5B44", "green"], ["#1E2126", "black"], ["#8E3F25", "brown"], ["#6B3E63", "plum"]],
  course: [["#2A52CC", "blue"], ["#3F7A5C", "green"], ["#C0603F", "orange"], ["#5B6372", "grey"]],
  practice: [["#C0603F", "orange"], ["#B4872C", "mustard"], ["#3F7A5C", "green"], ["#2A52CC", "blue"]],
  docs: [["#363C47", "charcoal"], ["#1E3D9E", "navy"], ["#5B6372", "slate"], ["#2F5B44", "green"]],
  australian: [["#ECE9DF", "cream", true], ["#E3E8F0", "grey", true], ["#F1E6D2", "sand", true]],
};

/** Thickness: the thinnest, and how much a long one adds. Height: the base, and how much it can vary. */
const SIZE: Record<SpineKind, { w: [number, number]; h: [number, number] }> = {
  book: { w: [30, 24], h: [180, 24] },
  guide: { w: [19, 8], h: [190, 12] },
  course: { w: [50, 14], h: [184, 10] },
  practice: { w: [30, 12], h: [158, 14] },
  docs: { w: [34, 18], h: [186, 12] },
  australian: { w: [22, 8], h: [128, 20] },
};

const CODE: Record<Exclude<SpineKind, "book">, string> = {
  guide: "WEB",
  course: "COURSE",
  practice: "PRAC",
  docs: "REF",
  australian: "AU",
};

/** A small stable number from a string, so an item looks the same on every visit. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * How much of a thickness range an effort fills: a few minutes is thin, hours
 * thicker, weeks or a slow read thickest, and a reference kept open sits in
 * the middle. A guess from the coach's words, never shown as a number.
 */
export function effortWeight(effort: string | undefined): number {
  const t = (effort ?? "").toLowerCase();
  const n = Number(/(\d+(?:\.\d+)?)/.exec(t)?.[1] ?? "1");
  if (!t) return 0.45;
  if (/week|month|semester|term|slow/.test(t)) return 0.95;
  if (/hour|hr\b/.test(t)) return Math.min(0.9, 0.3 + (Math.min(n, 20) / 20) * 0.6);
  if (/min/.test(t)) return Math.min(0.3, 0.08 + (n / 60) * 0.25);
  if (/day|chapter|exercise|look|open|as you|reference|need/.test(t)) return 0.55;
  return 0.45;
}

/** A title's spine words: before a colon or dash, and not too long to print. */
export function spineText(title: string): string {
  const main = title.split(/\s*[:|(]\s*|\s+[-–—]\s+/)[0]!.trim() || title.trim();
  return main.length > 34 ? `${main.slice(0, 33).trimEnd()}…` : main;
}

/** "005.133" → "005.13": a spine label holds six characters. */
const shortDdc = (ddc: string) => ddc.slice(0, 6);

/** The first three letters of the first author's surname, as a library prints them: "HAV". */
function cutter(by: string): string {
  const first = by.split(/\s*(?:,|;|&|\band\b)\s*/i)[0] ?? "";
  const surname = first.replace(/\((?:eds?|editors?)\.?\)/gi, "").trim().split(/\s+/).pop() ?? "";
  return surname.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
}

function lookFor(kind: SpineKind, key: string, title: string, effort: string | undefined, swatch: Swatch, book?: ShelfItem["book"], by = ""): SpineLook {
  const h = hash(key);
  const size = SIZE[kind];
  const label =
    kind === "book"
      ? [book?.ddc ? shortDdc(book.ddc) : "", cutter(by)].filter(Boolean)
      : [CODE[kind]];
  return {
    w: Math.round(size.w[0] + effortWeight(effort) * size.w[1]),
    h: size.h[0] + (h % (size.h[1] + 1)),
    color: swatch[0],
    colorName: swatch[1],
    dark: Boolean(swatch[2]),
    text: spineText(title),
    label,
  };
}

/* ── Items ─────────────────────────────────────────────────────────────────── */

/** A search pick's shape, from the coach's kind. */
function pickKind(kind: string): SpineKind {
  if (kind === "course") return "course";
  if (kind === "standard" || kind === "reference") return "docs";
  if (kind === "tool") return "practice";
  return "guide";
}

const siteName = (site: string) => site.replace(/^www\./, "");

/** What the page says about how it was checked. */
function pickChecked(p: KitPick): string {
  if (p.source === "career-library") return "From Faircopy's career library.";
  return p.why ? "Found by a web search; the coach picked it from what the search returned." : "Found by a web search, in its order: the coach couldn't review it.";
}

function shelfChecked(s: ShelfItem): string {
  if (s.checked === "open-library") return `Checked: it's in Open Library under this title and author${s.book?.freeCopy ? ", and the free copy opens" : ""}.`;
  if (s.checked === "search") return `Checked: a web search of ${hostOf(s.url)} found it under this name.`;
  return "Checked: the link opens, on a page with this name.";
}

/**
 * Everything in a kit, as items on the case: each gap's picks first (the
 * first of each is the one on the gaps card), then the shelf, then the
 * Australian bodies and guides. A link appears once.
 */
export function libraryItems(kit: ResourceKit): LibItem[] {
  const out: LibItem[] = [];
  const seen = new Set<string>();
  const tips = new Map(
    kit.tips.filter((t) => t.source && isWebLink(t.source.url)).map((t) => [linkKey(t.source!.url), t.tip]),
  );
  const swatchCount: Partial<Record<SpineKind, number>> = {};
  /** The next swatch of a kind, starting somewhere stable for the kit, so neighbours differ. */
  const nextSwatch = (kind: SpineKind): Swatch => {
    const list = kind === "guide" ? SWATCHES.guide.slice(3) : SWATCHES[kind];
    const n = swatchCount[kind] ?? hash(`${kit.builtAt}|${kind}`) % list.length;
    swatchCount[kind] = n + 1;
    return list[n % list.length]!;
  };
  /** Puts an item on the case; false when it's already there (or isn't a web link). */
  const add = (item: Omit<LibItem, "id" | "look">, swatch: Swatch): boolean => {
    if (!isWebLink(item.url)) return false;
    const id = linkKey(item.url);
    if (seen.has(id)) return false;
    seen.add(id);
    out.push({ ...item, id, look: lookFor(item.kind, id, item.title, item.effort, swatch, item.book, item.by) });
    return true;
  };
  const fromPick = (p: KitPick, extra: Pick<LibItem, "kind" | "when" | "gaps"> & Partial<LibItem>): Omit<LibItem, "id" | "look"> => ({
    url: p.url,
    title: p.title,
    by: p.source === "career-library" && p.site === "Career library" ? "Faircopy career library" : siteName(p.site),
    why: p.why,
    ...(p.get && { get: p.get }),
    ...(p.effort && { effort: p.effort }),
    ...(p.cost && { cost: p.cost }),
    ...(tips.has(linkKey(p.url)) && { tip: tips.get(linkKey(p.url)) }),
    ...(p.publishedDate && { publishedDate: p.publishedDate }),
    checked: pickChecked(p),
    ...extra,
  });

  // Each gap's picks: the first is the one on the gaps card, on the Now shelf in a
  // printout's paper by gap (so Fay can say "the mint printout"); the others are
  // on the case with the gap's sticker.
  kit.gaps.forEach((g, i) => {
    const n = i + 1;
    const picks = [...(kit.startWith?.forGap === n ? [kit.startWith] : []), ...g.picks];
    let carded = false;
    for (const p of picks) {
      const kind = pickKind(p.kind);
      // The first that makes it onto the case (a link already there doesn't) is the card's.
      const first = !carded;
      const swatch = first && kind === "guide" ? SWATCHES.guide[i % SWATCHES.guide.length]! : nextSwatch(kind);
      const added = add(
        fromPick(p, {
          kind,
          when: first ? "now" : (p.when ?? "now"),
          gaps: [n],
          ...(first && { gapPick: n }),
          ...(g.skill && { skill: g.skill }),
        }),
        swatch,
      );
      carded ||= added;
    }
  });
  // A first pick the coach found for no gap still goes first on the Now shelf.
  if (kit.startWith && !kit.startWith.forGap) {
    const kind = pickKind(kit.startWith.kind);
    add(fromPick(kit.startWith, { kind, when: "now", gaps: [] }), nextSwatch(kind));
  }

  for (const s of kit.shelf ?? []) {
    add(
      {
        url: s.url,
        title: s.title,
        by: s.by,
        kind: s.kind,
        when: s.when,
        why: s.why,
        ...(s.get && { get: s.get }),
        ...(s.effort && { effort: s.effort }),
        ...(s.cost && { cost: s.cost }),
        ...(s.use && { use: s.use }),
        gaps: (s.forGaps ?? []).filter((n) => n >= 1 && n <= kit.gaps.length),
        checked: shelfChecked(s),
        ...(s.book && { book: s.book }),
      },
      nextSwatch(s.kind),
    );
  }

  for (const p of [...kit.official, ...kit.guides]) {
    add(fromPick(p, { kind: "australian", when: p.when ?? "next", gaps: [] }), nextSwatch("australian"));
  }
  return out;
}

/* ── Fay ───────────────────────────────────────────────────────────────────── */

export type FayLine = { mood: "happy" | "think" | "idle"; text: string };

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const word = (n: number) => WORDS[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

/** What to do next: the first gap pick not finished, or that they're all done. */
export function nextLine(next: LibItem | null, gapPicks: number, noGaps: boolean): FayLine {
  if (noGaps) return { mood: "idle", text: "Get a Guidance read and I'll put one thing for each of your gaps on the Now shelf." };
  if (!next) {
    return gapPicks
      ? { mood: "happy", text: `All ${word(gapPicks)} gaps worked through. Re-take your Guidance read and see what's left.` }
      : { mood: "think", text: "Nothing good enough turned up for your gaps this time. The shelf still has what people in the job keep coming back to." };
  }
  const how = next.effort ? `${sentence(cap(next.effort))} It's for gap ${next.gapPick}.` : `It's for gap ${next.gapPick}.`;
  return { mood: "happy", text: `Next up: the ${next.look.colorName} ${NOUN[next.kind]} on the Now shelf. ${how}` };
}

/** What marking something means. */
export function statusLine(item: LibItem, status: Status | undefined, allGapsDone: boolean, gapPicks: number): FayLine | null {
  if (status === "completed") {
    if (!item.gapPick) return { mood: "happy", text: "Onto the finished pile it goes." };
    if (allGapsDone) return { mood: "happy", text: `All ${word(gapPicks)} gaps worked through. Re-take your Guidance read and see what's left.` };
    return { mood: "happy", text: item.skill ? "Stamped. Drill it in Study so it sticks." : "Stamped. One gap closer." };
  }
  if (status === "in_progress") return { mood: "idle", text: "Started. I've put a bookmark in it." };
  if (status === "saved") return { mood: "idle", text: "Saved. It's on your list now." };
  return null;
}

/** What Fay says when something's taken off the shelf. */
export function openLine(item: LibItem, status: Status | undefined): FayLine {
  if (status === "completed") return { mood: "happy", text: "You've finished this one. It's on the pile." };
  if (item.when === "later") return { mood: "think", text: "That one's for later. It'll keep." };
  if (item.gapPick) return { mood: "happy", text: `This is the one for gap ${item.gapPick}.${item.effort ? ` ${sentence(cap(item.effort))}` : ""}` };
  if (item.gaps.length) {
    const which = item.gaps.length > 1 ? `gaps ${item.gaps.join(" and ")}` : `gap ${item.gaps[0]}`;
    return { mood: "happy", text: `This one helps with ${which} as well.` };
  }
  if (item.kind === "australian") return { mood: "idle", text: "One for working in Australia: who registers, represents or guides people in the job." };
  return { mood: "idle", text: "Not tied to a gap. People in the job keep coming back to it." };
}

export function spotLine(gap: number, count: number): FayLine {
  const what = count === 1 ? "One thing helps" : `${cap(word(count))} things help`;
  return { mood: "think", text: `${what} with gap ${gap}. They're lit up on the shelf.` };
}
