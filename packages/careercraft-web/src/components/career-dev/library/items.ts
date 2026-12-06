/**
 * Learning → Resources as a small library: everything in a kit becomes an
 * item on one bookcase, and this file says how each one stands there.
 *
 * Its shape says what it is (a book, a printed article, a course binder, a
 * practice workbook, a reference volume, a professional body's booklet), its
 * thickness how long it takes, its shelf when it's for (Now, Next, Later), and
 * coloured stickers which of the learner's gaps it helps with. Nothing here
 * is invented: every item is something a real source returned (version 3
 * kits) or a pick or checked shelf item (earlier ones), its facts are its
 * source's own, and the spine label is a real Dewey number from Open Library,
 * or none.
 */
import type { ItemFacts, KitCost, KitPick, KitWhen, ResourceKit, ShelfItem } from "@/lib/careerCoach";

export type SpineKind = "book" | "guide" | "course" | "practice" | "docs" | "official" | "australian";
export type Status = "saved" | "in_progress" | "completed";

/** Gap sticker colours, gap 1 first. */
const GAP_COLORS = ["#E0644B", "#D9962B", "#3F67D6"];
export const gapColor = (gap: number) => GAP_COLORS[(gap - 1) % GAP_COLORS.length]!;

export const KIND_LABEL: Record<SpineKind, string> = {
  book: "Book",
  guide: "Article",
  course: "Course",
  practice: "Practice",
  docs: "Reference",
  official: "Professional body",
  australian: "Australian",
};

/** What Fay calls each shape: "the mint printout". */
const NOUN: Record<SpineKind, string> = {
  book: "book",
  guide: "printout",
  course: "binder",
  practice: "workbook",
  docs: "reference",
  official: "booklet",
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
  /** What it is, in one plain sentence (version 3 kits). */
  what?: string;
  /** The site it's on. */
  site: string;
  /** What its own source says: summary, picture, length, price, rating. */
  facts?: ItemFacts;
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
  official: [["#E3E8F0", "grey", true], ["#ECE9DF", "cream", true], ["#F1E6D2", "sand", true]],
  australian: [["#ECE9DF", "cream", true], ["#E3E8F0", "grey", true], ["#F1E6D2", "sand", true]],
};

/** Thickness: the thinnest, and how much a long one adds. Height: the base, and how much it can vary. */
const SIZE: Record<SpineKind, { w: [number, number]; h: [number, number] }> = {
  book: { w: [30, 24], h: [180, 24] },
  guide: { w: [19, 8], h: [190, 12] },
  course: { w: [50, 14], h: [184, 10] },
  practice: { w: [30, 12], h: [158, 14] },
  docs: { w: [34, 18], h: [186, 12] },
  official: { w: [24, 8], h: [132, 20] },
  australian: { w: [22, 8], h: [128, 20] },
};

const CODE: Record<Exclude<SpineKind, "book">, string> = {
  guide: "ART",
  course: "COURSE",
  practice: "PRAC",
  docs: "REF",
  official: "ORG",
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

/** How long it takes, in words a thickness can read: the source's own length first. */
function lengthWords(effort: string | undefined, facts: ItemFacts | undefined): string | undefined {
  if (facts?.minutes) return facts.minutes >= 60 ? `${Math.round(facts.minutes / 60)} hours` : `${facts.minutes} min`;
  if (facts?.length) return facts.length;
  if (facts?.pages) return facts.pages > 250 ? "slow read, weeks" : "a few hours";
  return effort;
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

function shelfChecked(s: ShelfItem, v3: boolean): string {
  if (!v3) {
    if (s.checked === "open-library") return `Checked: it's in Open Library under this title and author${s.book?.freeCopy ? ", and the free copy opens" : ""}.`;
    if (s.checked === "search") return `Checked: a web search of ${hostOf(s.url)} found it under this name.`;
    return "Checked: the link opens, on a page with this name.";
  }
  const chose = s.why ? "the coach chose it from what was real" : "in the source's own order: the coach couldn't choose";
  if (s.checked === "open-library") return `From Open Library's catalogue${s.book?.freeCopy ? ", with a free copy to read" : ""}; ${chose}.`;
  if (s.checked === "catalog") return `From ${s.facts?.provider ?? "the provider"}'s own catalogue; ${chose}.`;
  if (s.checked === "career-library") return `From Faircopy's career library; ${chose}.`;
  return `Found by a web search on ${s.site || hostOf(s.url)}; ${chose}. What it says about itself is from its own page.`;
}

/** A shelf item's shape on the case. */
const SHELF_SPINE: Record<ShelfItem["kind"], SpineKind> = {
  book: "book",
  course: "course",
  article: "guide",
  practice: "practice",
  official: "official",
  docs: "docs",
};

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
    out.push({ ...item, id, look: lookFor(item.kind, id, item.title, lengthWords(item.effort, item.facts), swatch, item.book, item.by) });
    return true;
  };

  // Version 3: everything is on the shelf, each gap's pick among it. The picks go
  // first, on Now, in their gap's paper; the rest keep the coach's order.
  if (kit.version === 3) {
    const pickFor = new Map<string, number>();
    kit.gaps.forEach((g, i) => {
      const p = g.picks[0];
      if (p && isWebLink(p.url) && !pickFor.has(linkKey(p.url))) pickFor.set(linkKey(p.url), i + 1);
    });
    const shelf = (kit.shelf ?? []).filter((s) => isWebLink(s.url));
    const ordered = [...shelf].sort((a, b) => (pickFor.get(linkKey(a.url)) ?? 99) - (pickFor.get(linkKey(b.url)) ?? 99));
    for (const s of ordered) {
      const gapPick = pickFor.get(linkKey(s.url));
      const kind = SHELF_SPINE[s.kind] ?? "guide";
      const skill = gapPick ? kit.gaps[gapPick - 1]?.skill : undefined;
      add(
        {
          url: s.url,
          title: s.title,
          by: s.by || s.facts?.provider || s.site || hostOf(s.url),
          site: s.site || hostOf(s.url),
          kind,
          when: gapPick ? "now" : s.when,
          why: s.why,
          ...(s.what && { what: s.what }),
          ...(s.get && { get: s.get }),
          ...(s.effort && { effort: s.effort }),
          ...(s.cost && { cost: s.cost }),
          ...(s.use && { use: s.use }),
          ...(tips.has(linkKey(s.url)) && { tip: tips.get(linkKey(s.url)) }),
          gaps: [...new Set([...(gapPick ? [gapPick] : []), ...(s.forGaps ?? [])])].filter((n) => n >= 1 && n <= kit.gaps.length),
          ...(gapPick && { gapPick }),
          ...(skill && { skill }),
          checked: shelfChecked(s, true),
          ...(s.book && { book: s.book }),
          ...(s.facts && { facts: s.facts }),
        },
        gapPick && kind === "guide" ? SWATCHES.guide[(gapPick - 1) % 3]! : nextSwatch(kind),
      );
    }
    return out;
  }
  const fromPick = (p: KitPick, extra: Pick<LibItem, "kind" | "when" | "gaps"> & Partial<LibItem>): Omit<LibItem, "id" | "look"> => ({
    url: p.url,
    title: p.title,
    by: p.source === "career-library" && p.site === "Career library" ? "Faircopy career library" : siteName(p.site),
    site: siteName(p.site),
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
        site: hostOf(s.url),
        kind: SHELF_SPINE[s.kind] ?? "docs",
        when: s.when,
        why: s.why,
        ...(s.get && { get: s.get }),
        ...(s.effort && { effort: s.effort }),
        ...(s.cost && { cost: s.cost }),
        ...(s.use && { use: s.use }),
        gaps: (s.forGaps ?? []).filter((n) => n >= 1 && n <= kit.gaps.length),
        checked: shelfChecked(s, false),
        ...(s.book && { book: s.book }),
      },
      nextSwatch(SHELF_SPINE[s.kind] ?? "docs"),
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

/** The first sentence of a source's summary, short enough for Fay's bubble. */
function firstSentence(summary: string | undefined): string {
  const s = (summary ?? "").split(/(?<=[.!?])\s/)[0]?.trim() ?? "";
  if (s.length <= 150) return s;
  // At a word when there's one late enough; a long address or run-on word is cut where it stands.
  const space = s.lastIndexOf(" ", 147);
  return `${s.slice(0, space > 90 ? space : 147).trim()}…`;
}

/** What Fay says when something's taken off the shelf: what it is, then what it's for. */
export function openLine(item: LibItem, status: Status | undefined): FayLine {
  if (status === "completed") return { mood: "happy", text: "You've finished this one. It's on the pile." };
  const about = item.what || firstSentence(item.facts?.summary);
  if (about) {
    const which = item.gaps.length > 1 ? `gaps ${item.gaps.join(" and ")}` : `gap ${item.gaps[0]}`;
    const tie = item.gapPick
      ? `It's the one for gap ${item.gapPick}.`
      : item.gaps.length
        ? `It helps with ${which}.`
        : item.when === "later"
          ? "It's for later. It'll keep."
          : "";
    return { mood: item.when === "later" ? "think" : "happy", text: [sentence(about), tie].filter(Boolean).join(" ") };
  }
  if (item.when === "later") return { mood: "think", text: "That one's for later. It'll keep." };
  if (item.gapPick) return { mood: "happy", text: `This is the one for gap ${item.gapPick}.${item.effort ? ` ${sentence(cap(item.effort))}` : ""}` };
  if (item.gaps.length) {
    const which = item.gaps.length > 1 ? `gaps ${item.gaps.join(" and ")}` : `gap ${item.gaps[0]}`;
    return { mood: "happy", text: `This one helps with ${which} as well.` };
  }
  if (item.kind === "australian" || item.kind === "official") return { mood: "idle", text: "One for working in Australia: who registers, represents or guides people in the job." };
  return { mood: "idle", text: "Not tied to a gap. People in the job keep coming back to it." };
}

export function spotLine(gap: number, count: number): FayLine {
  const what = count === 1 ? "One thing helps" : `${cap(word(count))} things help`;
  return { mood: "think", text: `${what} with gap ${gap}. They're lit up on the shelf.` };
}

/* ── Facts, as the opened item shows them ──────────────────────────────────── */

/** "5.6 hours", "45 minutes". */
export function minutesLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const h = Math.round(minutes / 6) / 10;
  return `${h % 1 ? h.toFixed(1) : h} hour${h === 1 ? "" : "s"}`;
}

/**
 * An item's facts as label and value, in the order a learner weighs them:
 * how long, how hard, what it costs, what it earns, what others thought.
 * Only what its source said; nothing is filled in.
 */
export function factRows(item: Pick<LibItem, "facts" | "kind">): Array<{ label: string; value: string }> {
  const f = item.facts ?? {};
  const rows: Array<{ label: string; value: string } | null> = [
    f.minutes ? { label: "Length", value: minutesLabel(f.minutes) } : f.length ? { label: "Length", value: f.length } : null,
    f.pages ? { label: "Pages", value: f.pages.toLocaleString("en-AU") } : null,
    f.level ? { label: "Level", value: f.level.charAt(0).toUpperCase() + f.level.slice(1) } : null,
    f.price ? { label: "Price", value: f.price } : null,
    f.certificate ? { label: "Earns", value: item.kind === "course" ? "A certificate" : "A credential" } : null,
    f.rating ? { label: "Rated", value: `${f.rating.value} / 5 by ${f.rating.count.toLocaleString("en-AU")}` } : null,
    f.readers ? { label: "Readers", value: `${f.readers.toLocaleString("en-AU")} on Open Library` } : null,
    f.published && item.kind !== "book" ? { label: "Published", value: f.published } : null,
  ];
  return rows.filter((r): r is { label: string; value: string } => r !== null);
}
