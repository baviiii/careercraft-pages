/**
 * Learning → Resources: a kit for the job in the "Going for" card.
 *
 * Guidance names the gaps; the kit hands over material for each one, and the
 * things anyone going for the job keeps coming back to: its professional
 * bodies and references, Australian career guides, interview guides and where
 * people in the job talk. Study stays the place for lessons and drills.
 *
 * The coach builds it (the web search, Faircopy's career library and community
 * posts, then one pass that can only pick pages those returned) and saves it,
 * so the tab opens on the last kit for this job and Refresh builds a new one.
 * A build takes about half a minute and the tab can be left meanwhile: the
 * build in progress is kept outside the component, so coming back picks it up
 * instead of starting another, and a job is only built for unasked once a
 * visit. A refresh that finds less keeps the saved kit (the coach refuses to
 * replace it, and the page keeps what it shows). The first video comes
 * through Study's video search, so nothing from YouTube is ever saved.
 *
 * Laid out like Study and Guidance: numbered sections that fold shut. Every
 * link can be saved, started and marked done, which counts towards its skill;
 * saved and started ones sit on top, finished ones at the bottom.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Compass, Library, Loader2, RotateCcw } from "lucide-react";

import {
  CAREER_COACH_AVAILABLE,
  careerCoach,
  CoachUnavailableError,
  type KitPick,
  type ResourceKit,
} from "@/lib/careerCoach";
import { supabase } from "@/integrations/supabase/client";
import { initials, logoUrl, validDomain } from "@/lib/brandLogos";
import { savedAgo, savedKey, useForgetSaved, useLatestSaved } from "@/lib/savedResults";
import { useMyResources, type MyResource } from "@/features/interview/lib/practiceData";
import { ResourceProgress } from "@/features/interview/components/ResourceProgress";
import { CoachNotConnected } from "./shared";
import { publishedYear } from "./study/dates";
import { NotebookSection } from "./study/NotebookSection";
import { VideoCard } from "./StudySkillLearning";
import "./study.css";
import "./kit.css";

type Tone = "cobalt" | "sage" | "wheat" | "clay" | "slate";

/* ── Builds in progress, kept across the tab being left and opened again ── */

const builds = new Map<string, Promise<ResourceKit>>();
/**
 * Jobs already built for once this visit without being asked. A kit with
 * nothing in it isn't saved, so without this every return to the tab would
 * pay for another build.
 */
const autoBuilt = new Set<string>();

// The next person to sign in on this computer mustn't pick up the last one's build.
supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    builds.clear();
    autoBuilt.clear();
  }
});

function startBuild(field: string, seniority?: string): Promise<ResourceKit> {
  const key = savedKey(field) ?? field;
  const running = builds.get(key);
  if (running) return running;
  const next = careerCoach
    .buildResourceKit({ field, ...(seniority && { seniority }) })
    .then((r) => r.kit)
    .finally(() => builds.delete(key));
  builds.set(key, next);
  return next;
}

/** What the coach said went wrong, without the transport's wrapping. */
function coachMessage(e: unknown): string {
  const raw = e instanceof Error ? e.message : "";
  const brace = raw.indexOf("{");
  if (brace >= 0) {
    try {
      const body = JSON.parse(raw.slice(brace)) as { error?: unknown };
      if (typeof body.error === "string" && body.error.trim()) return body.error;
    } catch {
      /* cut short or not JSON: fall through */
    }
  }
  if (e instanceof CoachUnavailableError && !/^Career coach error/.test(raw)) return raw;
  return "The coach couldn't build a kit just now. Try again in a moment.";
}

/* ── Small pieces ─────────────────────────────────────────────────────────── */

const KINDS: Record<string, { label: string; tone: Tone }> = {
  guide: { label: "Guide", tone: "cobalt" },
  course: { label: "Course", tone: "sage" },
  standard: { label: "Standard", tone: "slate" },
  reference: { label: "Reference", tone: "slate" },
  discussion: { label: "Discussion", tone: "wheat" },
  community: { label: "Community", tone: "clay" },
  tool: { label: "Tool", tone: "cobalt" },
};

function severityTone(level: string): Tone {
  const l = level.toLowerCase();
  if (l === "critical" || l === "high") return "clay";
  if (l === "important" || l === "medium") return "wheat";
  return "cobalt";
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The same link with or without a trailing slash or #anchor, as the coach compares them. */
function linkKey(url: string): string {
  return url.trim().replace(/#.*$/, "").replace(/\/+$/, "");
}

const isWebLink = (url: unknown): url is string => typeof url === "string" && /^https?:\/\//i.test(url.trim());

/**
 * The kit with only web links in it. The coach only ever saves those, but a
 * saved row is the learner's own to edit, so the page never trusts it to.
 */
function webOnly(kit: ResourceKit): ResourceKit {
  const picks = (list: KitPick[] | undefined) => (list ?? []).filter((p) => isWebLink(p?.url));
  return {
    ...kit,
    startWith: kit.startWith && isWebLink(kit.startWith.url) ? kit.startWith : null,
    gaps: (kit.gaps ?? []).map((g) => ({ ...g, picks: picks(g.picks) })),
    official: picks(kit.official),
    guides: picks(kit.guides),
    interviews: picks(kit.interviews),
    people: picks(kit.people),
    tips: (kit.tips ?? []).map((t) => ({ ...t, source: t.source && isWebLink(t.source.url) ? t.source : null })),
    suggested: (kit.suggested ?? []).filter((s) => isWebLink(s?.url)),
  };
}

/** Who a pick is from, as the page credits it. */
function siteLabel(p: KitPick): string {
  if (p.source === "career-library") return p.site === "Career library" ? "Faircopy career library" : `Career library · ${p.site}`;
  const site = p.site.replace(/^www\./, "");
  // Hacker News only when the link opens there: a story's own link is the article it shares.
  return site === "news.ycombinator.com" ? "Hacker News" : site;
}

/** "3 picks" / "1 pick". */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A closed section's line: how many, and from where. */
function shelfSummary(picks: KitPick[], empty: string): string {
  if (!picks.length) return empty;
  const sites = [...new Set(picks.map(siteLabel))].slice(0, 2).join(", ");
  return `${count(picks.length, "pick")} · ${sites}${picks.length > 2 ? "…" : ""}`;
}

function SiteIcon({ pick }: { pick: KitPick }) {
  const [failed, setFailed] = useState(false);
  if (pick.source === "career-library" && pick.site === "Career library") {
    return (
      <span className="kt-icon kt-icon--library" aria-hidden>
        <Library className="h-4 w-4" />
      </span>
    );
  }
  const domain = validDomain(pick.site.replace(/^www\./, ""));
  if (!domain || failed) {
    return (
      <span className="kt-icon kt-icon--initials" aria-hidden>
        {initials(pick.site || pick.title)}
      </span>
    );
  }
  return (
    <span className="kt-icon" aria-hidden>
      <img src={logoUrl(domain)} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    </span>
  );
}

/** A title that links out, its arrow kept on the line with the last word. */
function TitleLink({ title, url }: { title: string; url: string }) {
  const words = title.split(" ");
  const last = words.pop() ?? "";
  return (
    <a className="kt-card__title" href={url} target="_blank" rel="noreferrer">
      {words.length ? `${words.join(" ")} ` : ""}
      <span className="whitespace-nowrap">
        {last}
        <ArrowUpRight className="kt-card__arrow" aria-hidden />
      </span>
    </a>
  );
}

function KitCard({
  pick,
  skill,
  mine,
  featured = false,
  context,
}: {
  pick: KitPick;
  /** The skill finishing it counts towards. */
  skill?: string;
  mine?: MyResource;
  featured?: boolean;
  /** Under the coach's line: on the first pick, the gap it closes. */
  context?: ReactNode;
}) {
  const kind = KINDS[pick.kind] ?? KINDS.guide!;
  const year = publishedYear(pick.publishedDate);
  return (
    <article className={`kt-card${featured ? " kt-card--featured" : ""}`}>
      {featured && (
        <span className="kt-stamp" aria-hidden>
          Start here
        </span>
      )}
      <div className="kt-card__top">
        <SiteIcon pick={pick} />
        <p className="kt-card__site">
          {siteLabel(pick)}
          {year ? ` · ${year}` : ""}
        </p>
        <span className={`st-pill st-tone-${kind.tone}`}>{kind.label}</span>
      </div>
      <TitleLink title={pick.title} url={pick.url} />
      {pick.why && <p className="kt-card__why">{pick.why}</p>}
      {context}
      <div className="kt-card__foot">
        <ResourceProgress
          resource={{ url: pick.url, title: pick.title, provider: siteLabel(pick), skill }}
          status={mine?.status}
          rating={mine?.rating ?? null}
        />
      </div>
    </article>
  );
}

function MyResourceRow({ resource }: { resource: MyResource }) {
  return (
    <li className="kt-mine">
      <div className="min-w-0">
        {isWebLink(resource.url) ? (
          <a href={resource.url} target="_blank" rel="noreferrer" className="kt-mine__title">
            {resource.title}
          </a>
        ) : (
          <p className="kt-mine__title">{resource.title}</p>
        )}
        <p className="st-small truncate">{[resource.provider, resource.skill].filter(Boolean).join(" · ")}</p>
      </div>
      <ResourceProgress
        resource={{
          url: resource.url,
          title: resource.title,
          provider: resource.provider ?? undefined,
          skill: resource.skill ?? undefined,
        }}
        status={resource.status}
        rating={resource.rating}
      />
    </li>
  );
}

function Building({ field }: { field: string }) {
  return (
    <div className="kt-building" role="status" aria-live="polite">
      <div className="kt-building__head">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <p className="kt-building__title">Building your kit for {field}</p>
      </div>
      <ol className="kt-building__steps">
        <li>Reading the gaps in your Guidance</li>
        <li>Searching the web for each gap, the job's references, interviews and communities</li>
        <li>Checking Faircopy's Australian career guides</li>
        <li>The coach picks the best and says why each one is for you</li>
      </ol>
      <p className="st-small">About half a minute. You can open another tab meanwhile; it carries on.</p>
      <div className="kt-building__shelf" aria-hidden>
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

/* ── The panel ────────────────────────────────────────────────────────────── */

interface Shelf {
  id: string;
  title: string;
  tone: Tone;
  summary: ReactNode;
  /** What the index calls it, with its count. */
  index: string;
  n: number;
  body: ReactNode;
}

export default function ResourcesPanel({
  field,
  level,
  onNavigate,
  onDrill,
}: {
  field?: string;
  level?: string;
  /** Another Learning tab, e.g. "guidance". */
  onNavigate?: (tab: string) => void;
  /** Start a drill on a skill in Study. */
  onDrill?: (skill: string) => void;
}) {
  const forgetSaved = useForgetSaved();
  const saved = useLatestSaved<{ kit: ResourceKit }>("resource_kit", field);
  const guidance = useLatestSaved<unknown>("career_guidance", field);
  const { data: mine } = useMyResources();

  const [kit, setKit] = useState<ResourceKit | null>(null);
  // Built on this visit, rather than the saved one opened.
  const [fresh, setFresh] = useState(false);
  const [building, setBuilding] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [signals, setSignals] = useState<Record<string, number>>({});
  const alive = useRef(true);
  const autoTried = useRef(false);
  const shown = useRef<ResourceKit | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    shown.current = kit;
  }, [kit]);

  // The kit saved for this job, shown until they refresh. The panel is remounted
  // when the job changes, so a kit never crosses jobs.
  useEffect(() => {
    const s = saved.data;
    if (!s?.payload?.kit) return;
    setKit((current) => current ?? webOnly(s.payload.kit));
  }, [saved.data]);

  const build = useCallback(async () => {
    if (!field) return;
    setBuilding(true);
    setFailure(null);
    try {
      const next = webOnly(await startBuild(field, level));
      // Even when the tab was left meanwhile: coming back then opens on this kit.
      void forgetSaved("resource_kit");
      if (!alive.current) return;
      if (next.pickedBy === "none" && shown.current && shown.current.pickedBy !== "none") {
        // A kit with nothing in it isn't saved, so the one on screen still stands.
        setFailure(`Nothing new turned up just now${next.reason ? ` (${next.reason})` : ""}, so this is still your saved kit.`);
        return;
      }
      setKit(next);
      setFresh(true);
    } catch (e) {
      if (alive.current) setFailure(coachMessage(e));
    } finally {
      if (alive.current) setBuilding(false);
    }
  }, [field, level, forgetSaved]);

  // Still finding out whether a kit is saved: nothing to decide yet.
  const reading = saved.isLoading || (saved.isFetching && !saved.data);

  // First visit for this job (nothing saved), or a build still running from
  // before the tab was left: build, or pick that build up. Unasked, a job is
  // built for at most once a visit; after that it's the learner's button.
  useEffect(() => {
    if (autoTried.current || !field || !CAREER_COACH_AVAILABLE) return;
    const key = savedKey(field) ?? field;
    if (!builds.has(key)) {
      if (reading || saved.data || autoBuilt.has(key)) return;
      autoBuilt.add(key);
    }
    autoTried.current = true;
    void build();
  }, [field, reading, saved.data, build]);

  const myByLink = useMemo(() => new Map((mine ?? []).map((r) => [linkKey(r.url), r])), [mine]);
  const own = (p: KitPick) => myByLink.get(linkKey(p.url));
  const underway = (mine ?? []).filter((r) => r.status !== "completed");
  const finished = (mine ?? []).filter((r) => r.status === "completed");

  // The first video, through Study's search: the same request Study makes, so its cache serves both.
  const watch = useQuery({
    queryKey: ["kit-watch", field ?? "", kit?.watchSkill ?? ""],
    queryFn: () => careerCoach.skillVideos({ skill: kit!.watchSkill!, field }),
    enabled: Boolean(CAREER_COACH_AVAILABLE && field && kit?.watchSkill),
    staleTime: 6 * 60 * 60_000,
    retry: false,
  });
  const video = watch.data?.videos[0];

  const guidanceNewer = Boolean(
    kit && guidance.data && Date.parse(guidance.data.savedAt) > Date.parse(kit.builtAt) + 60_000,
  );
  const drill = (skill: string) => onDrill?.(skill);

  const open = (id: string) => {
    setSignals((s) => ({ ...s, [id]: (s[id] ?? 0) + 1 }));
    requestAnimationFrame(() =>
      document.getElementById(`study-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const shelves: Shelf[] = [];
  if (underway.length) {
    shelves.push({
      id: "kit-mine",
      title: "Your list",
      tone: "slate",
      summary: `${count(underway.length, "link")} saved or started`,
      index: "Your list",
      n: underway.length,
      body: (
        <ul className="kt-mines">
          {underway.map((r) => (
            <MyResourceRow key={r.url} resource={r} />
          ))}
        </ul>
      ),
    });
  }

  // A kit with nothing in it (nothing turned up at all) isn't saved; it only says why.
  const empty = kit?.pickedBy === "none";
  if (kit && !empty) {
    // The gap the first pick was found for, so its card can say what it closes.
    const startGap = kit.startWith?.forGap ? kit.gaps[kit.startWith.forGap - 1] : undefined;
    if (kit.startWith || video) {
      shelves.push({
        id: "kit-start",
        title: "Start with this",
        tone: "cobalt",
        summary: kit.startWith?.title ?? `A first video on ${kit.watchSkill}`,
        index: "Start here",
        n: (kit.startWith ? 1 : 0) + (video ? 1 : 0),
        body: (
          <div className={`kt-start${kit.startWith && video ? " kt-start--two" : ""}`}>
            {kit.startWith && (
              <KitCard
                pick={kit.startWith}
                featured
                mine={own(kit.startWith)}
                skill={startGap?.skill}
                context={
                  startGap && (
                    <div className="kt-closes">
                      <p className="kt-closes__label">Closes your gap</p>
                      <p className="kt-closes__gap">
                        <span>{startGap.gap}</span>
                        {startGap.severity && (
                          <span className={`st-pill st-tone-${severityTone(startGap.severity)}`}>{sentence(startGap.severity)}</span>
                        )}
                      </p>
                      {startGap.fix && <p className="kt-closes__fix">{startGap.fix}</p>}
                    </div>
                  )
                }
              />
            )}
            {video && (
              <div className="kt-watch">
                <p className="st-label st-tone-wheat">Watch first · {kit.watchSkill}</p>
                <VideoCard video={video} onPractise={drill} />
              </div>
            )}
          </div>
        ),
      });
    }

    const gapPicks = kit.gaps.reduce((n, g) => n + g.picks.length, 0);
    // With only the coach's suggestions, a list of gaps with nothing under each says nothing.
    if (kit.pickedBy !== "suggested") {
      shelves.push({
      id: "kit-gaps",
      title: "For your gaps",
      tone: "wheat",
      summary: kit.gaps.length
        ? `${count(gapPicks, "pick")} for ${count(kit.gaps.length, "gap")}${kit.gapsFrom === "guidance" ? " in your Guidance read" : ""}`
        : "Get a Guidance read to see material for your gaps",
      index: "Your gaps",
      n: gapPicks,
      body: kit.gaps.length ? (
        <div className="kt-gaps">
          <p className="kt-from">
            {kit.gapsFrom === "guidance" ? (
              <>
                From your latest Guidance read.{" "}
                <button type="button" className="st-textbtn" onClick={() => onNavigate?.("guidance")}>
                  Open Guidance
                </button>
              </>
            ) : (
              <>
                From your weakest tested skills.{" "}
                <button type="button" className="st-textbtn" onClick={() => onNavigate?.("guidance")}>
                  Get a Guidance read
                </button>{" "}
                for gaps beyond skills.
              </>
            )}
          </p>
          {kit.gaps.map((g, i) => (
            <div key={`${g.gap}-${i}`} className="kt-gap">
              <div className="kt-gap__head">
                <span className="kt-gap__n" aria-hidden>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="kt-gap__name">
                    <span>{g.gap}</span>
                    {g.severity && (
                      <span className={`st-pill st-tone-${severityTone(g.severity)} shrink-0`}>{sentence(g.severity)}</span>
                    )}
                  </p>
                  {g.fix && (
                    <p className="kt-gap__fix">
                      <span>Fastest fix:</span> {g.fix}
                    </p>
                  )}
                </div>
                {g.skill && onDrill && (
                  <button type="button" className="cc-action cc-action--ghost cc-action--sm shrink-0" onClick={() => drill(g.skill!)}>
                    Drill it
                  </button>
                )}
              </div>
              {g.picks.length ? (
                <div className="kt-grid">
                  {g.picks.map((p) => (
                    <KitCard key={p.url} pick={p} mine={own(p)} skill={g.skill} />
                  ))}
                </div>
              ) : (
                <p className="st-small kt-gap__none">Nothing good enough turned up for this one this time.</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="kt-cta">
          <Compass className="h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="kt-cta__title">Guidance names your gaps; this kit finds material for each one.</p>
            <p className="st-small mt-1">Get your read there, then refresh this kit.</p>
          </div>
          <button type="button" className="cc-action cc-action--sm shrink-0" onClick={() => onNavigate?.("guidance")}>
            Get my read
          </button>
        </div>
      ),
      });
    }

    const section = (id: string, title: string, tone: Tone, index: string, picks: KitPick[], empty: string) => {
      if (!picks.length) return;
      shelves.push({
        id,
        title,
        tone,
        summary: shelfSummary(picks, empty),
        index,
        n: picks.length,
        body: (
          <div className="kt-grid">
            {picks.map((p) => (
              <KitCard key={p.url} pick={p} mine={own(p)} />
            ))}
          </div>
        ),
      });
    };
    section("kit-official", "The job's references", "sage", "References", kit.official, "Professional bodies and standards");
    section("kit-guides", "Australian career guides", "clay", "Australian guides", kit.guides, "Getting in, pathways and pay");
    section("kit-interviews", "Interviews for this job", "cobalt", "Interviews", kit.interviews, "How its interviews go");
    section("kit-people", "People in the job", "slate", "People", kit.people, "Forums, groups and associations");

    if (kit.suggested.length) {
      shelves.push({
        id: "kit-suggested",
        title: "The coach's suggestions",
        tone: "slate",
        summary: `${count(kit.suggested.length, "suggestion")}: no page turned up good enough`,
        index: "Suggestions",
        n: kit.suggested.length,
        body: (
          <div className="space-y-4">
            <p className="st-note st-note--warn">
              No page good enough turned up{kit.reason ? ` (${kit.reason})` : ""}, so these are the coach's own
              suggestions. Each link opens the page it named when we could check it, and otherwise searches the web: check
              it before you rely on it.
            </p>
            <div className="kt-grid">
              {kit.suggested.map((s) => (
                <article key={s.url} className="kt-card">
                  <div className="kt-card__top">
                    <span className="kt-icon kt-icon--initials" aria-hidden>
                      {initials(s.title)}
                    </span>
                    <p className="kt-card__site">{s.linkKind === "direct" ? "Coach's pick · link checked" : "Searches the web"}</p>
                    <span className="st-pill">Coach suggestion</span>
                  </div>
                  <TitleLink title={s.title} url={s.url} />
                  {s.why && <p className="kt-card__why">{s.why}</p>}
                  {s.howToFind && (
                    <p className="st-small">
                      <span className="font-semibold">How to find it:</span> {s.howToFind}
                    </p>
                  )}
                  <div className="kt-card__foot">
                    <ResourceProgress
                      resource={{ url: s.url, title: s.title, provider: "Suggested by the coach" }}
                      status={myByLink.get(linkKey(s.url))?.status}
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        ),
      });
    }

    if (kit.tips.length) {
      shelves.push({
        id: "kit-tips",
        title: "Tips from these pages",
        tone: "wheat",
        summary: kit.tips[0]!.tip,
        index: "Tips",
        n: kit.tips.length,
        body: (
          <ol className="kt-tips">
            {kit.tips.map((t, i) => (
              <li key={i} className="kt-tip">
                <span className="kt-tip__n" aria-hidden>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="kt-tip__text">{t.tip}</p>
                  {t.source ? (
                    <a className="kt-tip__src" href={t.source.url} target="_blank" rel="noreferrer">
                      From {t.source.site.replace(/^www\./, "")}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  ) : (
                    <p className="kt-tip__src kt-tip__src--none">The coach's own advice</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ),
      });
    }
  }

  const kitPickCount = kit
    ? (kit.startWith ? 1 : 0) +
      kit.gaps.reduce((n, g) => n + g.picks.length, 0) +
      kit.official.length +
      kit.guides.length +
      kit.interviews.length +
      kit.people.length
    : 0;
  const gapsCovered = kit ? kit.gaps.filter((g) => g.picks.length).length : 0;
  const indexed = shelves.filter((s) => s.n > 0);

  return (
    <div className="cc-study cc-kit space-y-5">
      <CoachNotConnected />

      <header className="st-head">
        <div>
          <p className="st-label">{field ? `For ${field}${level ? ` · ${level}` : ""}` : "Your kit"}</p>
          <h2 className="st-h mt-2 text-[clamp(26px,3vw,34px)] leading-[1.1]">Resources</h2>
          {!field && <p className="st-body mt-2 max-w-xl">Pick the job you're going for at the top of the page.</p>}
          {field && kit && (
            <p className="st-small mt-2">
              {fresh ? "Just built" : savedAgo(kit.builtAt)}
              {kit.gapsFrom === "guidance" ? ", for the gaps in your Guidance read" : ""}.
            </p>
          )}
        </div>
        {kit && kitPickCount > 0 && (
          <div className="st-tallies">
            <div className="st-tally st-tone-cobalt">
              <p className="st-tally__n">{kitPickCount}</p>
              <p className="st-tally__label">picks for you</p>
            </div>
            {kit.gaps.length > 0 && (
              <div className="st-tally st-tone-wheat">
                <p className="st-tally__n">
                  {gapsCovered}
                  <small>/{kit.gaps.length}</small>
                </p>
                <p className="st-tally__label">gaps covered</p>
              </div>
            )}
            {kit.guides.length > 0 && (
              <div className="st-tally st-tone-clay">
                <p className="st-tally__n">{kit.guides.length}</p>
                <p className="st-tally__label">Australian guides</p>
              </div>
            )}
          </div>
        )}
      </header>

      {field && (kit || building || failure || (CAREER_COACH_AVAILABLE && !reading)) && (
        <div className="kt-bar">
          {indexed.length > 1 ? (
            <nav className="kt-index" aria-label="In this kit">
              {indexed.map((s) => (
                <button key={s.id} type="button" className={`kt-index__chip st-tone-${s.tone}`} onClick={() => open(s.id)}>
                  {s.index}
                  <span>{s.n}</span>
                </button>
              ))}
            </nav>
          ) : (
            <span />
          )}
          {CAREER_COACH_AVAILABLE && (
            <button type="button" className="cc-action cc-action--ghost cc-action--sm shrink-0" onClick={() => void build()} disabled={building}>
              {building ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden />}
              {building ? "Building…" : kit ? "Refresh kit" : failure ? "Try again" : "Build kit"}
            </button>
          )}
        </div>
      )}

      {guidanceNewer && !building && (
        <p className="st-note">
          Your Guidance read is newer than this kit.{" "}
          <button type="button" className="st-textbtn" onClick={() => void build()}>
            Refresh it
          </button>{" "}
          for material on its gaps.
        </p>
      )}
      {kit?.pickedBy === "ranked" && (
        <p className="st-note st-note--warn">
          In the search engine's order: the coach couldn't review these this time, so there's no line on why. Refresh to
          try again.
        </p>
      )}
      {failure && <p className="st-note st-note--warn">{failure}</p>}
      {empty && !building && (
        <p className="st-note st-note--warn">
          Nothing turned up for {field} this time{kit?.reason ? ` (${kit.reason})` : ""}. Try again in a moment.
        </p>
      )}

      {field && CAREER_COACH_AVAILABLE && !kit && !building && !failure && !reading && (
        <p className="st-note">No kit for {field} yet.</p>
      )}

      {building && !kit && field && <Building field={field} />}

      {!CAREER_COACH_AVAILABLE && <p className="st-small">Resources need the career coach.</p>}

      {shelves.map((s, i) => (
        <NotebookSection
          key={s.id}
          id={s.id}
          n={String(i + 1).padStart(2, "0")}
          title={s.title}
          tone={s.tone}
          summary={s.summary}
          openSignal={signals[s.id]}
        >
          <div className="pt-4">{s.body}</div>
        </NotebookSection>
      ))}

      {finished.length > 0 && (
        <details className="kt-finished">
          <summary>Finished ({finished.length})</summary>
          <ul className="kt-mines">
            {finished.map((r) => (
              <MyResourceRow key={r.url} resource={r} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
