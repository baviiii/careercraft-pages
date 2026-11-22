/* Learning's tabs by name, kept apart from the page so Interview Prep can
   send its old links here without loading the page. */

export type LearningTab = "study" | "resources" | "certifications" | "guidance" | "profile";

const TAB_IDS: readonly LearningTab[] = ["study", "resources", "certifications", "guidance", "profile"];

/** Older names for these tabs, from links into Interview Prep. */
const ALIASES: Record<string, LearningTab> = {
  learning: "study",
  pathway: "study",
  certs: "certifications",
  roadmap: "guidance",
  "career-coach": "guidance",
};

/** The Learning tab a ?tab= value names, or null if it isn't one. */
export function learningTab(param: string | null): LearningTab | null {
  if (!param) return null;
  if ((TAB_IDS as readonly string[]).includes(param)) return param as LearningTab;
  return Object.prototype.hasOwnProperty.call(ALIASES, param) ? ALIASES[param] : null;
}
