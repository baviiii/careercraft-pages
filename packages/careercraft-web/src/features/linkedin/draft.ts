/**
 * Craft → LinkedIn, what's ours on the site: LinkedIn's limits (the coach
 * holds its answer to the same ones, interview-coach-mcp domain/linkedin.ts),
 * and a draft read back from the coach or a saved row without trusting
 * either: a saved row is the learner's own to edit.
 */
import type { LinkedInDraft, LinkedInFrom } from "@/lib/careerCoach";

/** LinkedIn's own limits, in characters. */
export const LIMITS = { headline: 220, about: 2600, roleText: 2000 } as const;
/** The first skills, which LinkedIn shows as Top skills. */
export const TOP_SKILLS = 5;
/** The most of each text sent to the coach. */
export const SOURCE_MAX = 15_000;

export interface SavedDraft {
  linkedin: LinkedInDraft;
  from: LinkedInFrom;
  writtenAt: string;
}

const strings = (v: unknown, n: number) =>
  (Array.isArray(v) ? v : []).filter((s): s is string => typeof s === "string" && s.trim() !== "").slice(0, n);
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** A draft as the page shows it, or null when there's nothing in it to show. */
export function readDraft(raw: unknown): LinkedInDraft | null {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const headlines = strings(r.headlines, 3);
  const about = text(r.about);
  if (!headlines.length && !about) return null;
  const roles = (Array.isArray(r.roles) ? r.roles : [])
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .map((o) => ({ title: text(o.title), company: text(o.company), text: text(o.text), skills: strings(o.skills, 5) }))
    .filter((o) => o.title && o.text)
    .slice(0, 6);
  const fixes = (Array.isArray(r.fixes) ? r.fixes : [])
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .map((o) => ({ what: text(o.what), fix: text(o.fix) }))
    .filter((o) => o.what && o.fix)
    .slice(0, 6);
  return { headlines, about, roles, skills: strings(r.skills, 15), openTo: strings(r.openTo, 5), fixes };
}

/** A saved row's payload as the page shows it, or null. */
export function readSaved(payload: unknown): SavedDraft | null {
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const linkedin = readDraft(p.linkedin);
  if (!linkedin) return null;
  const from = (p.from && typeof p.from === "object" ? p.from : {}) as Record<string, unknown>;
  return {
    linkedin,
    from: { ...(typeof from.resume === "string" && { resume: from.resume }), linkedin: from.linkedin === true },
    writtenAt: typeof p.writtenAt === "string" ? p.writtenAt : "",
  };
}

/** A role as LinkedIn's Experience shows it: "Registered Nurse · Bayside Private Hospital". */
export const roleLine = (r: { title: string; company: string }) => (r.company ? `${r.title} · ${r.company}` : r.title);
