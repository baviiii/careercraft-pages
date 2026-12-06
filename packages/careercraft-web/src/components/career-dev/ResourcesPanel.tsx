/**
 * Learning → Resources: a kit for the job in the "Going for" card, laid out as
 * a small library (library/).
 *
 * Guidance names the gaps; the kit hands over one thing for each, pinned on a
 * card, and a bookcase for the job: books, courses and programs, articles,
 * practice and the professional bodies, each one something a real source
 * returned (Open Library, a provider's catalogue, the web search, Faircopy's
 * career library), chosen by the coach, and carrying its source's own facts.
 * Study stays the place for lessons and drills; Networking and Interview Prep
 * are a sticky note away.
 *
 * The coach builds it and saves it, so the tab opens on the last kit for this
 * job and Refresh builds a new one. A build takes about half a minute
 * and the tab can be left meanwhile: the build in progress is kept outside the
 * component (lib/useCoachBuild, shared with Networking), so coming back picks
 * it up instead of starting another, and a job is only built for unasked once
 * a visit. A refresh that finds less keeps the saved kit (the coach refuses to
 * replace it, and the page keeps what it shows).
 */
import { useEffect, useState } from "react";
import { Compass, Loader2, RotateCcw } from "lucide-react";

import { CAREER_COACH_AVAILABLE, careerCoach, type ItemFacts, type KitPick, type ResourceKit, type ShelfItem } from "@/lib/careerCoach";
import { initials } from "@/lib/brandLogos";
import { savedAgo, useLatestSaved } from "@/lib/savedResults";
import { coachMessage, useCoachBuild } from "@/lib/useCoachBuild";
import { useMyResources, type MyResource } from "@/features/interview/lib/practiceData";
import { ResourceProgress } from "@/features/interview/components/ResourceProgress";
import { ONLINE, useHomeCities } from "@/features/networking/cities";
import { TitleLink } from "./linkParts";
import { CoachNotConnected } from "./shared";
import { Library } from "./library/Library";
import { isWebLink, linkKey } from "./library/items";
import "./study.css";
import "./kit.css";

const text = (v: unknown): string => (typeof v === "string" ? v : "");
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;

const COSTS = ["free", "free-tier", "through-work", "paid"] as const;
const WHENS = ["now", "next", "later"] as const;
const SHELF_KINDS = ["book", "course", "article", "practice", "official", "docs"] as const;
const CHECKS = ["open-library", "link", "search", "catalog", "career-library"] as const;

/** A number the page can print: finite, whole, in range. */
const whole = (v: unknown, max: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) && v > 0 && v <= max ? Math.round(v) : undefined;

/** An https link with no characters that could leave an attribute. */
const httpsLink = (v: unknown): v is string => typeof v === "string" && v.length <= 600 && /^https:\/\/[^\s"'<>]+$/i.test(v);

/** An item's facts as far as the page can show them: text as text, numbers in range, the picture https. */
function cleanFacts(raw: unknown): ItemFacts | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const f = raw as Record<string, unknown>;
  const r = f.rating && typeof f.rating === "object" ? (f.rating as Record<string, unknown>) : null;
  const value = r && typeof r.value === "number" && r.value > 0 && r.value <= 5 ? r.value : undefined;
  const rated = r ? whole(r.count, 100_000_000) : undefined;
  const facts: ItemFacts = {
    ...(text(f.summary) && { summary: text(f.summary).slice(0, 420) }),
    ...(httpsLink(f.image) && { image: f.image }),
    ...(text(f.provider) && { provider: text(f.provider).slice(0, 80) }),
    ...(whole(f.minutes, 525_600) && { minutes: whole(f.minutes, 525_600) }),
    ...(text(f.length) && { length: text(f.length).slice(0, 30) }),
    ...(whole(f.pages, 5000) && { pages: whole(f.pages, 5000) }),
    ...(text(f.level) && { level: text(f.level).slice(0, 30) }),
    ...(text(f.price) && { price: text(f.price).slice(0, 40) }),
    ...(f.certificate === true && { certificate: true }),
    ...(value && rated && { rating: { value, count: rated } }),
    ...(whole(f.readers, 10_000_000) && { readers: whole(f.readers, 10_000_000) }),
    ...(text(f.published) && { published: text(f.published).slice(0, 20) }),
    ...(Array.isArray(f.subjects) && { subjects: [...new Set(f.subjects.map((t) => text(t).slice(0, 40)).filter(Boolean))].slice(0, 5) }),
  };
  return Object.keys(facts).length ? facts : undefined;
}

/** A pick with a web link and a title, and only text where the page shows text. */
function cleanPick(p: KitPick): KitPick | null {
  if (!isWebLink(p?.url) || !text(p.title).trim()) return null;
  return {
    ...p,
    title: text(p.title),
    site: text(p.site),
    why: text(p.why),
    kind: text(p.kind),
    source: text(p.source),
    get: text(p.get) || undefined,
    effort: text(p.effort) || undefined,
    cost: oneOf(p.cost, COSTS),
    when: oneOf(p.when, WHENS),
    publishedDate: text(p.publishedDate) || undefined,
    forGap: Number.isInteger(p.forGap) ? p.forGap : undefined,
  };
}

function cleanShelf(list: unknown): ShelfItem[] {
  const out: ShelfItem[] = [];
  for (const s of Array.isArray(list) ? (list as Array<Partial<ShelfItem>>) : []) {
    const kind = oneOf(s?.kind, SHELF_KINDS);
    if (!kind || !isWebLink(s.url) || !text(s.title).trim()) continue;
    const b = s.book;
    const facts = cleanFacts(s.facts);
    out.push({
      kind,
      title: text(s.title),
      by: text(s.by),
      url: s.url,
      ...(text(s.site) && { site: text(s.site) }),
      ...(text(s.what) && { what: text(s.what) }),
      why: text(s.why),
      get: text(s.get),
      effort: text(s.effort),
      cost: oneOf(s.cost, COSTS),
      when: oneOf(s.when, WHENS) ?? "next",
      ...(text(s.use) && { use: text(s.use) }),
      forGaps: Array.isArray(s.forGaps) ? s.forGaps.filter((n): n is number => Number.isInteger(n)) : [],
      checked: oneOf(s.checked, CHECKS) ?? "link",
      ...(b &&
        isWebLink(b.page) && {
          book: {
            page: b.page,
            // The cover's address is built from this number, so it has to be one.
            ...(Number.isInteger(b.coverId) && b.coverId! > 0 && { coverId: b.coverId }),
            ...(Number.isInteger(b.year) && { year: b.year }),
            ...(isWebLink(b.freeCopy) && { freeCopy: b.freeCopy }),
            ...(typeof b.ddc === "string" && /^\d{3}(?:\.\d+)?$/.test(b.ddc) && { ddc: b.ddc }),
          },
        }),
      ...(facts && { facts }),
    });
  }
  return out;
}

/**
 * The kit with only web links, and only values the page knows how to show. The
 * coach only ever saves those, but a saved row is the learner's own to edit,
 * so the page never trusts it to: a field it can't show is dropped, not shown.
 */
function webOnly(kit: ResourceKit): ResourceKit {
  const picks = (list: KitPick[] | undefined) =>
    (Array.isArray(list) ? list : []).map(cleanPick).filter((p): p is KitPick => p !== null);
  return {
    ...kit,
    version: kit.version === 3 ? 3 : undefined,
    startWith: kit.startWith ? cleanPick(kit.startWith) : null,
    gaps: (Array.isArray(kit.gaps) ? kit.gaps : []).map((g) => ({
      gap: text(g?.gap),
      ...(text(g?.severity) && { severity: text(g.severity) }),
      ...(text(g?.fix) && { fix: text(g.fix) }),
      ...(text(g?.skill) && { skill: text(g.skill) }),
      picks: picks(g?.picks),
    })),
    official: picks(kit.official),
    guides: picks(kit.guides),
    tips: (Array.isArray(kit.tips) ? kit.tips : [])
      .filter((t) => text(t?.tip))
      .map((t) => ({
        tip: text(t.tip),
        source: t.source && isWebLink(t.source.url) ? { title: text(t.source.title), url: t.source.url, site: text(t.source.site) } : null,
      })),
    ...(kit.shelf !== undefined && { shelf: cleanShelf(kit.shelf) }),
    suggested: (Array.isArray(kit.suggested) ? kit.suggested : [])
      .filter((x) => isWebLink(x?.url) && text(x.title))
      .map((x) => ({ ...x, title: text(x.title), why: text(x.why), howToFind: text(x.howToFind), linkKind: text(x.linkKind), type: text(x.type) })),
    ...(kit.reason !== undefined && { reason: text(kit.reason) || undefined }),
  };
}

const NONE: MyResource[] = [];

/** "3 links" / "1 link". */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

/** What a build does, and about when each part starts (seconds in). */
const BUILD_STEPS: Array<[number, string]> = [
  [0, "Reading the gaps in your Guidance"],
  [2, "Looking for books on each gap in Open Library"],
  [4, "Finding courses, articles and practice, Australian providers first where it matters"],
  [12, "The coach chooses your shelf from what's real, and says why each one is for you"],
  [30, "Reading each pick's own page for its length, price and rating"],
];

/** The build's progress, counted from when it started: coming back to the tab mid-build picks up where it is. */
function Building({ field, since }: { field: string; since: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  const [shownAt] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - (since ?? shownAt)) / 1000));
  const at = BUILD_STEPS.filter(([from]) => seconds >= from).length - 1;
  return (
    <div className="kt-building" role="status" aria-live="polite">
      <div className="kt-building__head">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <p className="kt-building__title">Stocking your shelf for {field}</p>
      </div>
      <ol className="kt-building__steps">
        {BUILD_STEPS.map(([, label], i) => (
          <li key={label} className={i < at ? "done" : i === at ? "now" : "later"} aria-current={i === at ? "step" : undefined}>
            {label}
          </li>
        ))}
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

/** The gaps card's picks finished, as a ring. */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <svg className="lb-ring" viewBox="0 0 46 46" aria-hidden>
      <circle className="lb-ring__bg" cx="23" cy="23" r={r} />
      <circle className="lb-ring__fg" cx="23" cy="23" r={r} strokeDasharray={c} style={{ strokeDashoffset: c * (1 - done / total) }} />
    </svg>
  );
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
  const guidance = useLatestSaved<unknown>("career_guidance", field);
  const { data: mine } = useMyResources();
  const homes = useHomeCities();
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  // The saved kit, or one built for this job (the panel is remounted when the
  // job changes, so a kit never crosses jobs). See lib/useCoachBuild.
  const {
    result: kit,
    fresh,
    building,
    since,
    failure,
    reading,
    build,
  } = useCoachBuild<ResourceKit>({
    type: "resource_kit",
    field,
    fromSaved: (payload) => {
      const saved = (payload as { kit?: ResourceKit } | null)?.kit;
      return saved ? webOnly(saved) : null;
    },
    run: () => careerCoach.buildResourceKit({ field: field!, ...(level && { seniority: level }) }).then((r) => r.kit),
    clean: webOnly,
    keptMessage: (next) => `Nothing new turned up just now${next.reason ? ` (${next.reason})` : ""}, so this is still your saved kit.`,
    failMessage: (e) => coachMessage(e, "The coach couldn't build a kit just now. Try again in a moment."),
  });

  const inKit = new Set(
    kit
      ? [
          ...(kit.startWith ? [kit.startWith.url] : []),
          ...kit.gaps.flatMap((g) => g.picks.map((p) => p.url)),
          ...kit.official.map((p) => p.url),
          ...kit.guides.map((p) => p.url),
          ...(kit.shelf ?? []).map((s) => s.url),
        ].map(linkKey)
      : [],
  );
  const underway = (mine ?? []).filter((r) => r.status !== "completed" && !inKit.has(linkKey(r.url)));
  const finished = (mine ?? []).filter((r) => r.status === "completed");
  const city = homes.data?.find((c) => c !== ONLINE) ?? null;

  const guidanceNewer = Boolean(
    kit && guidance.data && Date.parse(guidance.data.savedAt) > Date.parse(kit.builtAt) + 60_000,
  );
  // A kit with nothing in it (nothing turned up at all) isn't saved; it only says why.
  const empty = kit?.pickedBy === "none" && !kit.shelf?.length;
  const shelfOnly = kit?.pickedBy === "none" && Boolean(kit.shelf?.length);
  const showLibrary = Boolean(kit && !empty && kit.pickedBy !== "suggested");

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
        {field && (kit || building || failure || (CAREER_COACH_AVAILABLE && !reading)) && (
          <div className="lb-prog">
            {showLibrary && progress.total > 0 && (
              <>
                <Ring done={progress.done} total={progress.total} />
                <div>
                  <p className="lb-prog__n">
                    <b>{progress.done}</b> of {progress.total}
                  </p>
                  <p className="lb-prog__l">gap picks finished</p>
                </div>
              </>
            )}
            {CAREER_COACH_AVAILABLE && (
              <button type="button" className="cc-action cc-action--ghost cc-action--sm shrink-0" onClick={() => void build()} disabled={building}>
                {building ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden />}
                {building ? "Building…" : kit ? "Refresh kit" : failure ? "Try again" : "Build kit"}
              </button>
            )}
          </div>
        )}
      </header>

      {guidanceNewer && !building && (
        <p className="st-note">
          Your Guidance read is newer than this kit.{" "}
          <button type="button" className="st-textbtn" onClick={() => void build()}>
            Refresh it
          </button>{" "}
          for material on its gaps.
        </p>
      )}
      {kit && kit.version !== 3 && !empty && CAREER_COACH_AVAILABLE && !building && (
        <p className="st-note">
          New: real books, courses and articles for your job, each with what it is, how long it takes and what it costs.{" "}
          <button type="button" className="st-textbtn" onClick={() => void build()}>
            Refresh your kit
          </button>{" "}
          to restock your shelf.
        </p>
      )}
      {kit?.pickedBy === "ranked" && (
        <p className="st-note st-note--warn">
          Your shelf is in the sources' own order: the coach couldn't choose this time, so there's no line on why. Refresh to
          try again.
        </p>
      )}
      {shelfOnly && !building && (
        <p className="st-note st-note--warn">
          Nothing new turned up this time{kit?.reason ? ` (${kit.reason})` : ""}, so this is the shelf you had. Refresh to
          search again.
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

      {building && !kit && field && <Building field={field} since={since} />}

      {!CAREER_COACH_AVAILABLE && <p className="st-small">Resources need the career coach.</p>}

      {kit && showLibrary && kit.gaps.length === 0 && (
        <div className="kt-cta">
          <Compass className="h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="kt-cta__title">Guidance names your gaps; this card fills with one thing for each.</p>
            <p className="st-small mt-1">Get your read there, then refresh this kit.</p>
          </div>
          <button type="button" className="cc-action cc-action--sm shrink-0" onClick={() => onNavigate?.("guidance")}>
            Get my read
          </button>
        </div>
      )}

      {kit && showLibrary && (
        <Library
          kit={kit}
          mine={mine ?? NONE}
          plate={`${field ?? kit.field}${level ? ` · ${level}` : ""}`}
          city={city}
          onDrill={onDrill}
          onGuidance={() => onNavigate?.("guidance")}
          onProgress={setProgress}
        />
      )}

      {kit?.pickedBy === "suggested" && kit.suggested.length > 0 && (
        <section className="space-y-4">
          <p className="st-note st-note--warn">
            No page good enough turned up{kit.reason ? ` (${kit.reason})` : ""}, so these are the coach's own suggestions.
            Each link opens the page it named when we could check it, and otherwise searches the web: check it before you
            rely on it.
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
                    status={(mine ?? []).find((r) => linkKey(r.url) === linkKey(s.url))?.status}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {underway.length > 0 && (
        <details className="kt-finished">
          <summary>Also on your list ({count(underway.length, "link")} saved or started elsewhere)</summary>
          <ul className="kt-mines">
            {underway.map((r) => (
              <MyResourceRow key={r.url} resource={r} />
            ))}
          </ul>
        </details>
      )}
      {finished.length > 0 && (
        <details className="kt-finished">
          <summary>Everything you've finished ({finished.length})</summary>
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
