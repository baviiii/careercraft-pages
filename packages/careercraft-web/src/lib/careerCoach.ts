/**
 * careerCoach — typed, REAL-ONLY client for the career-development surface of
 * interview-coach-mcp (career guidance, certifications, roadmaps, study engine,
 * personalization). Companion to `interviewCoach.ts`, same contract:
 *
 * There is no mock path. If VITE_INTERVIEW_MCP_URL is not set, or the MCP is
 * unreachable / errors, calls throw CoachUnavailableError and the UI shows
 * "not available at the moment" — never fabricated data.
 *
 * Identity is the user's Supabase access token, forwarded as the bearer; the
 * MCP verifies it and scopes every DB read/write by RLS.
 */
import { supabase } from "@/integrations/supabase/client";

const MCP_URL = (import.meta.env.VITE_INTERVIEW_MCP_URL as string | undefined)?.replace(/\/$/, "");

export const CAREER_COACH_AVAILABLE = Boolean(MCP_URL);

export class CoachUnavailableError extends Error {
  constructor(message = "Career coach is not available at the moment.") {
    super(message);
    this.name = "CoachUnavailableError";
  }
}

/* ── Wire shapes (what the MCP REST routes return) ───────────────────────── */

export interface Proof {
  kind: string;
  label: string;
  stat: string;
  url: string;
}

export interface CareerGoal {
  targetField?: string | null;
  targetRole?: string | null;
  seniority?: string | null;
  jobRoleType?: string | null;
  interviewTypes?: string[] | null;
}

/** What a typed job really is, for confirming a role before it's saved. */
export interface FieldPreview {
  input: string;
  /** False when the input isn't a recognisable job — nothing below is invented then. */
  known: boolean;
  /** The standard title employers advertise ("sparky" → "Electrician"). */
  canonicalTitle: string;
  interviewStyle: string | null;
  keySkills: string[];
  /** Required ones first. Model knowledge — confirm with the issuing body. */
  credentials: Array<{ name: string; required: boolean; note: string; source: string }>;
  /** What each stored career level is called in this job, e.g. { entry: "Apprentice" }. */
  levels: Partial<Record<string, string>>;
}

export interface CareerProfile {
  userId: string;
  goal: CareerGoal | null;
  readiness: { level: string; averageRecentScore: number | null; recentScores: number[] };
  skills: {
    tracked: number;
    weakest: Array<{ name: string; proficiency: number; trend: string }>;
    strongest: Array<{ name: string; proficiency: number; trend: string }>;
  };
  certifications: Array<{
    name: string;
    issuer: string | null;
    status: "active" | "expiring_soon" | "expired";
    expiryDate: string | null;
    recognized: boolean;
    skillsVouchedFor: string[];
  }>;
  practice: Record<string, unknown> | null;
  jobPipeline: { total: number; active: number; interviews: number; offers: number; recentTitles: string[] } | null;
  milestonesAchieved: number;
  resumeOnFile: boolean;
  persona: Record<string, unknown> | null;
  missingSignals: string[];
}

export interface CareerGuidance {
  headline?: string;
  assessment?: { whereYouAre?: string; momentum?: string; marketPosition?: string };
  strengthsToSell?: Array<{ strength: string; evidence: string; howToPitch: string }>;
  gapsToClose?: Array<{ gap: string; severity: string; fastestFix: string }>;
  certificationMoves?: Array<{ action: string; certification: string; why: string; timeline: string }>;
  trajectoryOptions?: Array<{
    path: string;
    viability: number;
    whyItFits: string;
    firstMilestone: string;
    timeToCredible: string;
  }>;
  narrative?: { elevatorPitch?: string; linkedinHeadline?: string; storyArc?: string };
  nextActions?: Array<{ action: string; impact: string; due: string }>;
}

export interface CertificationFacts {
  held: Array<{
    name: string;
    issuer: string | null;
    status: string;
    expiryDate: string | null;
    recognized: boolean;
    skillsVouchedFor: string[];
  }>;
  expiringSoon: string[];
  expired: string[];
  certifiedSkills: string[];
}

export interface CertificationAnalysis {
  portfolioVerdict?: string;
  coverage?: { covered?: string[]; missing?: string[]; redundant?: string[] };
  expiryAlerts?: Array<{ certification: string; status: string; action: string }>;
  marketValue?: Array<{ certification: string; value: string; why: string }>;
  interviewTalkingPoints?: Array<{ certification: string; talkingPoint: string }>;
  gapsVsTarget?: string[];
}

export interface CertificationPlan {
  recommendations?: Array<{
    certificationId: string | null;
    name: string;
    /** Who awards it (older saved plans lack it). */
    issuer?: string | null;
    /** The issuer's website, for its logo. */
    issuerDomain?: string | null;
    priority: number;
    whyThisOne: string;
    prepPlan: string;
    estimatedWeeks: number | null;
    /** What it costs in Australia, in Australian dollars. */
    examCostAud?: number | null;
    /** Plans saved before costs were in AUD. */
    examCostUsd?: number | null;
    /** The cost is the coach's knowledge, not the catalog's. */
    costIsEstimate?: boolean;
    roi: string;
  }>;
  skipForNow?: Array<{ name: string; why: string }>;
  sequencingNote?: string;
}

export interface RoadmapPhase {
  name: string;
  weeks: string;
  objective: string;
  skillTargets?: Array<{ skill: string; from: number; to: number }>;
  actions?: Array<{ type: string; action: string; cadence: string; doneWhen: string }>;
  checkpoint?: { test: string; passBar: string };
}

export interface CareerRoadmap {
  title?: string;
  northStar?: string;
  phases?: RoadmapPhase[];
  certificationTrack?: Array<{ certification: string; targetWeek: number; why: string }>;
  interviewCadence?: { mocksPerWeek: number; focusRotation: string[] };
  weeklyRhythm?: Array<{ day: string; block: string; minutes: number }>;
  riskFactors?: Array<{ risk: string; mitigation: string }>;
}

export interface StudyPlanWeek {
  week: number;
  theme: string;
  targetSkills: string[];
  sessions: Array<{
    day: string;
    minutes: number;
    method: string;
    activity: string;
    skill: string;
    resourceTitle: string | null;
  }>;
  milestone: string;
}

export interface StudyPlan {
  goal?: string;
  weeks?: StudyPlanWeek[];
  spacedReviewRules?: string[];
  successMetric?: string;
}

export interface Drill {
  skill: string;
  type: string;
  prompt: string;
  difficulty: string;
  timeboxMinutes: number;
  idealAnswerPoints: string[];
  selfCheck: string[];
}

export interface DrillScheduling {
  skill: string;
  proficiency: number;
  difficulty: string;
  whyNow: string;
  nextReviewInDays: number;
}

/** One of the drill's ideal points, as the coach marked it against the answer. */
export interface DrillPointMark {
  point: string;
  mark: "covered" | "partial" | "missing";
  /** The words in the answer that show it, located by character offsets. */
  quote: { start: number; end: number; text: string } | null;
  note: string;
}

export interface DrillEvaluation {
  points: DrillPointMark[];
  /** 0–1: covered counts 1, partial 0.5. */
  coverage: number;
  /** A wrong or unsafe claim caps the score. */
  cap: { max: number; reason: string } | null;
  fellBack: boolean;
  whatWorked: string;
  whatsMissing: string;
  oneThingToTry: string;
}

export interface DrillResult {
  skill: string;
  score: number;
  /** "coach" when the answer was marked; "self" for a self-rating. */
  scoredBy: "coach" | "self";
  evaluation: DrillEvaluation | null;
  previousProficiency: number;
  newProficiency: number;
  delta: number;
  nextReviewInDays: number;
  verdict: string;
  persisted: boolean;
}

/** Why a pathway is thinner than ideal — surfaced so "empty" never reads as "broken". */
export interface Degradation {
  degraded: boolean;
  reasons: string[];
}

export interface PathwayTarget {
  skill: string;
  from: number;
  to: number;
}

export interface PathwayResource {
  id: string;
  title: string;
  type: string;
  difficulty?: string;
  provider?: string;
  /** A real catalogue row, or something the community was found recommending. */
  source: "catalog" | "community";
  url?: string;
  stat?: string | null;
  priority: number;
  whyRecommended: string;
  /** The target skill it builds: finishing it counts towards this skill. */
  forSkill?: string;
  /** The learner's own status, when they've saved or started it. */
  myStatus?: ResourceStatus;
  /** For the coach's own picks: "direct" when the page it named was opened and checked, "search" when the link searches for it. */
  linkKind?: "direct" | "search";
}

/** Where to find accredited training for a skill in Australia (the national register, or the government's course search). */
export interface OfficialTrainingLink {
  skill: string;
  title: string;
  provider: string;
  url: string;
  linkKind: "official";
}

/** A YouTube video for learning one skill. Title and thumbnail are YouTube's own; `why` is the coach's. */
export interface StudyVideo {
  skill: string;
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  url: string;
  durationSeconds: number;
  views: number;
  publishedAt: string;
  why: string;
  source: "youtube";
}

export interface SkillVideos {
  skill: string;
  field: string;
  videos: StudyVideo[];
  /** "coach": judged by the coach; "ranked": by views and length only; "none": nothing to show. */
  pickedBy: "coach" | "ranked" | "none";
  _meta?: { source: "YouTube"; reason?: string };
}

/** A web page worth opening for one skill. `site` is shown with it: the source is always credited. */
export interface WebPick {
  title: string;
  url: string;
  site: string;
  why: string;
  publishedDate?: string;
}

export interface SkillWeb {
  skill: string;
  field: string;
  /** Practitioners' discussions (discussion sites only). */
  discussions: WebPick[];
  /** Courses and guides that teach the skill. */
  guides: WebPick[];
  provider?: "tavily" | "aws";
  pickedBy: "coach" | "ranked" | "none";
  _meta?: { source?: string; reason?: string };
}

export type ResourceStatus = "saved" | "in_progress" | "completed";

/* Learning → Resources: the coach's kit for one job (interview-coach-mcp domain/resource-kit.ts). */

export type KitKind = "guide" | "course" | "standard" | "reference" | "discussion" | "community" | "tool";

export type KitCost = "free" | "free-tier" | "through-work" | "paid";
export type KitWhen = "now" | "next" | "later";

/** A page in the kit: always one a search or Faircopy's career library returned. */
export interface KitPick {
  title: string;
  url: string;
  site: string;
  /** The coach's line to the learner; empty when it couldn't review the kit. */
  why: string;
  kind: KitKind | string;
  source: "web" | "career-library" | "hacker-news" | "reddit" | string;
  publishedDate?: string;
  /** On "start with this": the gap (from 1) it was found for. */
  forGap?: number;
  /** The coach's lines (kits from 2026-12 on): what they'll be able to do after it, how long, what it costs, when. */
  get?: string;
  effort?: string;
  cost?: KitCost;
  when?: KitWhen;
}

/** What an item's own source says about it (its page, Open Library, a provider's catalogue). Every field is optional. */
export interface ItemFacts {
  /** The source's own description, plain text. */
  summary?: string;
  /** Its cover, logo or preview image (https). */
  image?: string;
  /** Who offers it: a university, a platform, a publisher. */
  provider?: string;
  minutes?: number;
  /** How long it runs when that's a calendar ("4 weeks"). */
  length?: string;
  pages?: number;
  level?: string;
  /** As the source shows it ("Free", "A$1,250"). */
  price?: string;
  certificate?: boolean;
  /** Out of 5, and how many rated it. */
  rating?: { value: number; count: number };
  /** Open Library readers with it on their list. */
  readers?: number;
  published?: string;
  subjects?: string[];
}

/**
 * Something on the shelf. Kits from 2026-12-06 on (version 3): a book, course,
 * article, place to practise or professional body a real source returned (Open
 * Library, a provider's catalogue, the web search, Faircopy's career library),
 * chosen by the coach and carrying its source's facts. Earlier kits' items were
 * named by the coach and checked ("docs" were references).
 */
export interface ShelfItem {
  kind: "book" | "course" | "article" | "practice" | "official" | "docs";
  title: string;
  /** A book's authors; otherwise who runs it ("" for a web page: its facts say). */
  by: string;
  url: string;
  /** The site it's on ("coursera.org"). Version 3 only. */
  site?: string;
  /** What it is, in one plain sentence. Version 3 only. */
  what?: string;
  why: string;
  get: string;
  effort: string;
  cost?: KitCost;
  when: KitWhen;
  use?: string;
  /** The gaps (from 1) it helps with. */
  forGaps: number[];
  /** Where it came from (version 3: open-library, search, catalog, career-library); earlier kits: how it was checked. */
  checked: "open-library" | "link" | "search" | "catalog" | "career-library";
  book?: { page: string; coverId?: number; year?: number; freeCopy?: string; ddc?: string };
  facts?: ItemFacts;
}

export interface KitGap {
  /** As Guidance or the skill matrix names it. */
  gap: string;
  severity?: string;
  /** Guidance's fastest fix. */
  fix?: string;
  /** Set when the gap is a tested skill: Study can drill it. */
  skill?: string;
  picks: KitPick[];
}

export interface ResourceKit {
  /** 3: everything is on the shelf with its facts, and each gap's pick is also there. Absent from earlier kits. */
  version?: 3;
  field: string;
  gapsFrom: "guidance" | "skills" | "none";
  startWith: KitPick | null;
  gaps: KitGap[];
  official: KitPick[];
  guides: KitPick[];
  /** Kits saved before 2026-12 only; the page no longer shows them (Interview Prep and Networking have their own pages). */
  interviews?: KitPick[];
  people?: KitPick[];
  /** A skill to watch one lesson on first; its video comes from skillVideos, never saved. */
  watchSkill: string | null;
  tips: Array<{ tip: string; source: { title: string; url: string; site: string } | null }>;
  /** Kits from 2026-12 on: books, courses, practice and references, each one checked. Absent from older kits. */
  shelf?: ShelfItem[];
  /** Only when nothing turned up: the coach's own suggestions, each link opening the page or a web search. */
  suggested: Array<{ title: string; url: string; linkKind: string; why: string; howToFind: string; type: string }>;
  /** "ranked": in the search engine's order, the coach couldn't review them. "none": no search picks (there may still be a shelf). */
  pickedBy: "coach" | "ranked" | "suggested" | "none";
  reason?: string;
  builtAt: string;
}

/* Grow → Networking: events and groups near the learner (interview-coach-mcp domain/networking.ts). */

export interface NetEvent {
  title: string;
  url: string;
  site: string;
  /** Read from the page's own text: the first day (YYYY-MM-DD; the 1st for a month-only date). */
  when: { date: string; precision: "day" | "month"; label: string; time?: string };
  online: boolean;
  kind: "meetup" | "networking" | "workshop" | "talk" | "conference" | "careers" | "social";
  why: string;
  /** The search's passage from the page, word for word: what the listing itself says. */
  about?: string;
}

export interface NetGroup {
  name: string;
  url: string;
  site: string;
  kind: "professional body" | "meetup group" | "community" | "union" | "network";
  why: string;
  /** As for an event: the page's own words. */
  about?: string;
}

export interface Networking {
  field: string;
  /** The city it was built for, or "Online". */
  city: string;
  events: NetEvent[];
  online: NetEvent[];
  groups: NetGroup[];
  /** Each event site's own live search for the job near the city. */
  browse: Array<{ name: string; url: string; note: string }>;
  tips: Array<{ tip: string; source: { title: string; url: string; site: string } | null }>;
  gapsFrom: "guidance" | "skills" | "none";
  pickedBy: "coach" | "ranked" | "none";
  reason?: string;
  builtAt: string;
}

/* Networking → Groups to join (interview-coach-mcp domain/communities.ts). */

export interface NetCommunity {
  name: string;
  /** The group's own page. */
  url: string;
  platform: "facebook" | "reddit" | "linkedin";
  /** Who it's for, as its own name and text say. */
  reach: "city" | "state" | "australia" | "anywhere";
  /** As the search result says it, e.g. "4.7K members". */
  members?: string;
  access?: "private" | "public";
  why: string;
  /** The search's passage from the group's own page, word for word. */
  about?: string;
  /** A subreddit's threads that the searches turned up, titles as posted. */
  threads?: Array<{ title: string; url: string }>;
}

export interface Communities {
  field: string;
  /** The city it was built for, or "Online". */
  city: string;
  groups: NetCommunity[];
  pickedBy: "coach" | "ranked" | "none";
  reason?: string;
  builtAt: string;
}

/* Craft → LinkedIn (interview-coach-mcp domain/linkedin.ts). */

export interface LinkedInDraft {
  headlines: string[];
  about: string;
  roles: Array<{ title: string; company: string; text: string; skills: string[] }>;
  /** The first five are LinkedIn's Top skills. */
  skills: string[];
  /** Job titles for Open to work. */
  openTo: string[];
  /** Only when their LinkedIn as it is now was sent. */
  fixes: Array<{ what: string; fix: string }>;
}

/** What a draft was written from: the résumé's name, and whether their LinkedIn was sent too. */
export interface LinkedInFrom {
  resume?: string;
  linkedin: boolean;
}

/** One event as the coach is told about it (interview-coach-mcp schemas.ts netEventRef): only a description. */
export interface NetEventRef {
  title: string;
  url: string;
  site?: string;
  kind?: string;
  /** As the page shows it: "Thursday 4 December 2026 · 6:00 pm". */
  when?: string;
  /** The city, or "Online". */
  place?: string;
  why?: string;
  about?: string;
}

/** Networking → Get ready, for one event (interview-coach-mcp domain/event-prep.ts). Saved as "event_prep". */
export interface EventPrep {
  /** What to say when someone asks what they do: first person, from their own résumé. */
  intro: string;
  questions: string[];
  beforeYouGo: string;
  /** What their résumé doesn't say that would make the intro stronger. */
  missing: string | null;
}

export interface PathwayDrill {
  skill: string;
  difficulty: string;
  whyNow: string;
  nextReviewInDays: number;
}

/**
 * One call that always returns something to do — targets, a plan, resources, the
 * next drill and the next mock — even for a learner with an empty database.
 */
export interface LearningPathway {
  field: string;
  targetRole: string | null;
  /** What the plan explores, when it isn't the main plan for the job (older plans lack it). */
  explore?: string | null;
  focus: {
    skills: string[];
    /** Where the targets came from: tested matrix, career goal, or research. */
    source: string;
    why: string;
    fromLastInterview: boolean;
  };
  targets: PathwayTarget[];
  plan: StudyPlan;
  resources: PathwayResource[];
  /** True when nothing real backed the resources — the coach's own picks (each link still opens). */
  unsourcedResources: boolean;
  /** Accredited training for the skills that are normally learned that way (Australia; older saved pathways lack it). */
  officialTraining?: OfficialTrainingLink[];
  nextDrill: PathwayDrill;
  nextMock: {
    field: string;
    seniority: string | null;
    focusAreas: string[];
    questionTypes: string[] | null;
    why: string;
  };
}

export interface ConceptExplanation {
  concept?: string;
  levels?: { intuition?: string; working?: string; interviewGrade?: string };
  workedExample?: string;
  commonPitfalls?: string[];
  interviewAngles?: string[];
  checkYourself?: Array<{ question: string; answerSketch: string }>;
  relatedConcepts?: string[];
  proof?: Proof | null;
}

/* ── Transport ───────────────────────────────────────────────────────────── */

async function post<T>(path: string, body: unknown): Promise<T> {
  if (!MCP_URL) throw new CoachUnavailableError();

  const { data, error } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (error || !token) {
    throw new CoachUnavailableError("Please sign in to use the career coach.");
  }

  let res: Response;
  try {
    res = await fetch(`${MCP_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new CoachUnavailableError();
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new CoachUnavailableError(`Career coach error (${res.status})${text ? `: ${text.slice(0, 200)}` : ""}`);
  }
  return (await res.json()) as T;
}

/* ── Public API ──────────────────────────────────────────────────────────── */

export const careerCoach = {
  available: CAREER_COACH_AVAILABLE,

  /** Everything the coach knows about this user. Deterministic + instant. */
  async getProfile(): Promise<CareerProfile> {
    return post<CareerProfile>("/api/career/profile", {});
  },

  /** Full personalized career read; optionally answers a specific question. */
  async getGuidance(input: {
    question?: string;
    targetRole?: string;
    targetField?: string;
    horizonMonths?: number;
  }): Promise<{ guidance: CareerGuidance; recommendationId: string | null }> {
    return post("/api/career/guidance", input);
  },

  /** What a typed job really is ("sparky" → Electrician), for confirming a role before saving it. */
  async previewField(field: string): Promise<FieldPreview> {
    return post("/api/career/field-preview", { field });
  },

  /** Analyze the held certification portfolio vs the target role. */
  async analyzeCertifications(input: { targetRole?: string; targetField?: string } = {}): Promise<{
    facts: CertificationFacts;
    analysis: CertificationAnalysis;
  }> {
    return post("/api/career/certifications/analyze", input);
  },

  /** Ranked next-certification plan (vetted catalog, budget/time aware). */
  async recommendCertifications(input: {
    targetField?: string;
    seniority?: string;
    /** Australian dollars. */
    budgetAud?: number;
    hoursPerWeek?: number;
    count?: number;
  } = {}): Promise<{ plan: CertificationPlan; topPickProof: Proof | null; recommendationId: string | null }> {
    return post("/api/career/certifications/recommend", input);
  },

  /** Record a newly earned certification; credits its skills in the matrix. */
  async logCertification(input: {
    name: string;
    issuer?: string;
    issueDate?: string;
    expiryDate?: string;
    credentialId?: string;
    credentialUrl?: string;
  }): Promise<{
    certificationId: string | null;
    persisted: boolean;
    status: string;
    recognized: { catalogId: string; name: string; level: string; marketSignal: string } | null;
    skillsCredited: string[];
    note: string;
  }> {
    return post("/api/career/certifications/log", input);
  },

  /** Week-addressed roadmap to a target role. */
  async buildRoadmap(input: {
    targetRole: string;
    targetField?: string;
    horizonWeeks?: number;
    hoursPerWeek?: number;
  }): Promise<{ roadmap: CareerRoadmap; skeleton: unknown; recommendationId: string | null }> {
    return post("/api/career/roadmap", input);
  },

  /** Re-synthesize the coaching persona from all current signals. */
  async refreshPersona(input: { focus?: string } = {}): Promise<{
    persona: Record<string, unknown> | null;
    confidence: number | null;
    basedOn: string[];
    persisted: boolean;
  }> {
    return post("/api/career/persona/refresh", input);
  },

  /**
   * The whole learning pathway in one call. Unlike buildStudyPlan, this never
   * errors on a cold start — it derives targets from the career goal or field
   * research when nothing has been tested yet, and reports what it had to fall
   * back to in `degraded`.
   */
  async getLearningPathway(input: {
    field?: string;
    weeks?: number;
    hoursPerWeek?: number;
    /** Something to explore ("cloud security"): a plan built around it, kept beside the main one. */
    explore?: string;
  } = {}): Promise<{
    pathway: LearningPathway;
    recommendationId: string | null;
    _meta?: { degraded?: Degradation };
  }> {
    return post("/api/learning/pathway", input);
  },

  /** Sequenced week-by-week study plan over the weakest (or chosen) skills. */
  async buildStudyPlan(input: {
    skills?: string[];
    weeks?: number;
    hoursPerWeek?: number;
    goal?: string;
  } = {}): Promise<{
    plan: StudyPlan;
    targets: Array<{ skill: string; from: number; to: number }>;
    recommendationId: string | null;
  }> {
    return post("/api/study/plan", input);
  },

  /** The next spaced-repetition drill (scheduler picks unless skill given). */
  async nextDrill(
    input: {
      skill?: string;
      field?: string;
      /** A task from the study plan to build the drill around. */
      focus?: string;
    } = {},
  ): Promise<{ drill: Drill; scheduling: DrillScheduling }> {
    return post("/api/study/drill", input);
  },

  /**
   * Finish a drill. With answerText (and the drill) the coach marks the answer
   * against the drill's ideal points; with only a score it's a self-rating.
   * Either way the skill matrix updates.
   */
  async recordDrillResult(input: {
    skill: string;
    score?: number;
    answerText?: string;
    drill?: Pick<Drill, "prompt" | "type" | "difficulty" | "idealAnswerPoints">;
    field?: string;
    drillType?: string;
    notes?: string;
  }): Promise<DrillResult> {
    return post("/api/study/drill/result", input);
  },

  /** Layered concept explanation with worked example + interview angles. */
  async explainConcept(input: {
    concept: string;
    level?: "eli5" | "working" | "interview";
    field?: string;
  }): Promise<ConceptExplanation> {
    return post("/api/study/explain", input);
  },

  /** The best few YouTube videos for learning one skill (empty, with a reason, when none are good enough). */
  async skillVideos(input: { skill: string; field?: string; max?: number }): Promise<SkillVideos> {
    return post("/api/study/videos", input);
  },

  /** The website of the organisation behind each name (skills, certifications, tools), for its logo; null for none. */
  async brandSites(names: string[]): Promise<{ sites: Record<string, string | null> }> {
    return post("/api/brand/sites", { names });
  },

  /** Practitioners' discussions and courses or guides for one skill (empty, with a reason, when none are good enough). */
  async skillWebResources(input: { skill: string; field?: string; max?: number }): Promise<SkillWeb> {
    return post("/api/study/web", input);
  },

  /**
   * Learning → Resources: build and save a kit for the job — material for the
   * gaps in the latest Guidance read, the job's references, Australian career
   * guides, interview guides and where people in the job talk. About half a minute.
   */
  async buildResourceKit(input: { field: string; seniority?: string }): Promise<{ kit: ResourceKit; recommendationId: string | null }> {
    return post("/api/resources/kit", input);
  },

  /**
   * Grow → Networking for the job near a city (or "Online"): upcoming events,
   * the groups that run them, and each event site's own search. Saved as
   * "networking". About half a minute.
   */
  async buildNetworking(input: { field: string; city: string; seniority?: string }): Promise<{ networking: Networking; recommendationId: string | null }> {
    return post("/api/networking", input);
  },

  /**
   * Networking → Groups to join near a city (or "Online"): the Facebook
   * groups, subreddits and LinkedIn groups for the job. Saved as
   * "net_communities". About half a minute.
   */
  async findCommunities(input: { field: string; city: string; seniority?: string }): Promise<{ communities: Communities; recommendationId: string | null }> {
    return post("/api/networking/groups", input);
  },

  /**
   * Craft → LinkedIn: the learner's profile written for the job, from their
   * résumé as text and, optionally, their LinkedIn as it is now. Saved as
   * "linkedin_profile". One model call.
   */
  async writeLinkedIn(input: {
    field?: string;
    seniority?: string;
    resume?: string;
    resumeName?: string;
    linkedin?: string;
  }): Promise<{ linkedin: LinkedInDraft; field: string; from: LinkedInFrom; recommendationId: string | null }> {
    return post("/api/linkedin", input);
  },

  /**
   * Networking → Get ready for one event: an intro in the learner's words from
   * their résumé, questions for the people there, one thing to look up first.
   * Saved as "event_prep" against the event's link. One model call.
   */
  async prepEvent(input: { field?: string; seniority?: string; event: NetEventRef }): Promise<{ prep: EventPrep; recommendationId: string | null }> {
    return post("/api/networking/prep", input);
  },

  /** After an event: a short note to each person met there (at most five), from the learner's own notes. Not saved by the coach. */
  async followUpEvent(input: {
    field?: string;
    event: NetEventRef;
    people: Array<{ name: string; note?: string }>;
  }): Promise<{ notes: Array<{ name: string; note: string }> }> {
    return post("/api/networking/follow-up", input);
  },

  /**
   * Save, start or finish a resource: a catalogue row by resourceId, or any
   * link by url. Finishing one credits its skill once.
   */
  async trackResourceProgress(input: {
    resourceId?: string;
    url?: string;
    title?: string;
    provider?: string;
    skill?: string;
    status: ResourceStatus;
    progressPercent?: number;
    rating?: number;
    notes?: string;
  }): Promise<{
    resourceId: string | null;
    url: string | null;
    status: ResourceStatus;
    previousStatus: ResourceStatus | null;
    persisted: boolean;
    skillsCredited: string[];
  }> {
    return post("/api/study/resource/progress", input);
  },

};
