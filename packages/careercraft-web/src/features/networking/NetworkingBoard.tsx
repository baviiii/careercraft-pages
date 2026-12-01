/**
 * Networking for one job and one city (or online): what the coach found,
 * built and saved through lib/useCoachBuild, in numbered sections that fold
 * shut. Events are tickets on a calendar (EventsShelf), groups are cards with
 * their marks (GroupCard), and each event site's own search is a tile. Groups
 * to join online (CommunityCard) are a build of their own, so a page saved
 * before them gets them on its own, and a slow one never holds up the events.
 * The page around it (NetworkingPage) picks the job and the city.
 */
import { useMemo, useState, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { ArrowUpRight, Loader2, RotateCcw } from "lucide-react";

import { CoachNotConnected } from "@/components/career-dev/shared";
import { NotebookSection } from "@/components/career-dev/study/NotebookSection";
import {
  CAREER_COACH_AVAILABLE,
  careerCoach,
  type Communities,
  type NetCommunity,
  type NetEvent,
  type NetGroup,
  type Networking,
} from "@/lib/careerCoach";
import { savedAgo } from "@/lib/savedResults";
import { coachMessage, useCoachBuild } from "@/lib/useCoachBuild";

import { ONLINE } from "./cities";
import { groupSearches, PLATFORM } from "./communities";
import CommunityCard from "./CommunityCard";
import { auToday, upcoming } from "./dates";
import EventsShelf from "./EventsShelf";
import { listingText, spotlight } from "./events";
import GroupCard from "./GroupCard";
import { bare, hostOf, nameOf, type Tone } from "./hosts";
import { Logo } from "./marks";
import "@/components/career-dev/study.css";
import "@/components/career-dev/kit.css";
import "./networking.css";

const isWebLink = (url: unknown): url is string => typeof url === "string" && /^https?:\/\//i.test(url.trim());

/**
 * The page with only web links and events still to come. The coach only saves
 * those, but a saved page can be days old, and a saved row is the learner's
 * own to edit, so the page never trusts it to.
 */
function tidy(n: Networking): Networking {
  const today = auToday();
  const events = (list: NetEvent[] | undefined) =>
    (list ?? []).filter((e) => isWebLink(e?.url) && upcoming(e, today)).map((e) => ({ ...e, about: listingText(e.about) }));
  return {
    ...n,
    events: events(n.events),
    online: events(n.online),
    groups: (n.groups ?? []).filter((g): g is NetGroup => isWebLink(g?.url)).map((g) => ({ ...g, about: listingText(g.about) })),
    browse: (n.browse ?? []).filter((l) => isWebLink(l?.url)),
    tips: (n.tips ?? []).map((t) => ({ ...t, source: t.source && isWebLink(t.source.url) ? t.source : null })),
  };
}

/** The same for the groups to join, and each one's threads. */
function tidyCommunities(c: Communities): Communities {
  return {
    ...c,
    groups: (c.groups ?? [])
      .filter((g): g is NetCommunity => isWebLink(g?.url) && Object.prototype.hasOwnProperty.call(PLATFORM, g.platform))
      .map((g) => ({
        ...g,
        about: listingText(g.about),
        threads: (g.threads ?? []).filter((t) => isWebLink(t?.url) && typeof t.title === "string"),
      })),
  };
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const STALE_MS = 7 * 24 * 60 * 60 * 1000;

interface Shelf {
  id: string;
  title: string;
  tone: Tone;
  summary: ReactNode;
  index: string;
  n: number;
  body: ReactNode;
}

export default function NetworkingBoard({ field, level, city }: { field: string; level?: string; city: string }) {
  const online = city === ONLINE;
  const today = useMemo(auToday, []);
  const [signals, setSignals] = useState<Record<string, number>>({});
  const { result: net, fresh, building, failure, reading, build } = useCoachBuild<Networking>({
    type: "networking",
    field,
    scope: city,
    fromSaved: (payload, scope) => {
      const saved = (payload as { networking?: Networking } | null)?.networking;
      return saved && saved.city?.toLowerCase() === scope.toLowerCase() ? tidy(saved) : null;
    },
    run: () => careerCoach.buildNetworking({ field, city, ...(level && { seniority: level }) }).then((r) => r.networking),
    clean: tidy,
    keptMessage: (next) => `Nothing new turned up just now${next.reason ? ` (${next.reason})` : ""}, so this is still your saved page.`,
    failMessage: (e) => coachMessage(e, "The coach couldn't look for events just now. Try again in a moment."),
  });
  const join = useCoachBuild<Communities>({
    type: "net_communities",
    field,
    scope: city,
    fromSaved: (payload, scope) => {
      const saved = (payload as { communities?: Communities } | null)?.communities;
      return saved && saved.city?.toLowerCase() === scope.toLowerCase() ? tidyCommunities(saved) : null;
    },
    run: () => careerCoach.findCommunities({ field, city, ...(level && { seniority: level }) }).then((r) => r.communities),
    clean: tidyCommunities,
    keptMessage: (next) => `No new groups turned up just now${next.reason ? ` (${next.reason})` : ""}, so these are still your saved ones.`,
    failMessage: (e) => coachMessage(e, "The coach couldn't look for groups just now. Try again in a moment."),
  });
  const groupsToJoin = join.result?.groups ?? [];

  /** Events and groups to join, both looked for again. */
  const lookAgain = () => {
    void build();
    void join.build();
  };

  const open = (id: string) => {
    setSignals((s) => ({ ...s, [id]: (s[id] ?? 0) + 1 }));
    requestAnimationFrame(() => document.getElementById(`study-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const shelves: Shelf[] = [];
  if (net) {
    if (!online) {
      shelves.push({
        id: "net-events",
        title: `Coming up near ${city}`,
        tone: "wheat",
        summary: net.events.length
          ? `${count(net.events.length, "event")}, soonest ${net.events[0]!.when.label}`
          : `Nothing with a date yet near ${city}`,
        index: "Coming up",
        n: net.events.length,
        body: net.events.length ? (
          <EventsShelf events={net.events} today={today} city={city} field={field} level={level} tone="wheat" withCalendar />
        ) : (
          <p className="st-note">
            Nothing with a date turned up near {city} for the next two months. The groups below post theirs, and each site's own
            search is further down.
          </p>
        ),
      });
    }
    if (online || net.online.length) {
      shelves.push({
        id: "net-online",
        title: "Online",
        tone: "cobalt",
        summary: net.online.length ? count(net.online.length, "event") : "Nothing online with a date yet",
        index: "Online",
        n: net.online.length,
        body: net.online.length ? (
          <EventsShelf events={net.online} today={today} city={city} field={field} level={level} tone="cobalt" withCalendar={online} />
        ) : (
          <p className="st-note">Nothing online with a date turned up for the next two months. Try each site's own search below.</p>
        ),
      });
    }
    if (net.groups.length) {
      shelves.push({
        id: "net-groups",
        title: online ? "Who runs events for the job" : "Who runs events here",
        tone: "sage",
        summary: `${count(net.groups.length, "group")}: ${net.groups
          .slice(0, 2)
          .map((g) => nameOf(g.name))
          .join(", ")}${net.groups.length > 2 ? "…" : ""}`,
        index: "Groups",
        n: net.groups.length,
        body: (
          <div className="nt-groups">
            {net.groups.map((g) => (
              <GroupCard key={g.url} group={g} />
            ))}
          </div>
        ),
      });
    }
  }
  shelves.push({
    id: "net-join",
    title: online ? "Groups to join online" : `Groups to join near ${city}`,
    tone: "clay",
    summary: groupsToJoin.length
      ? `${count(groupsToJoin.length, "group")}: ${groupsToJoin
          .slice(0, 2)
          .map((g) => g.name)
          .join(", ")}${groupsToJoin.length > 2 ? "…" : ""}`
      : join.building
        ? "Looking for Facebook groups, subreddits and LinkedIn groups"
        : "Facebook, Reddit, LinkedIn and Threads",
    index: "To join",
    n: groupsToJoin.length,
    body: <GroupsToJoin field={field} city={city} join={join} />,
  });
  if (net) {
    shelves.push({
      id: "net-sites",
      title: "Look on each site",
      tone: "slate",
      summary: net.browse.map((l) => l.name).join(", "),
      index: "Each site",
      n: net.browse.length,
      body: (
        <div className="space-y-3">
          <p className="st-small">
            Each site's own search for {field} {online ? "online" : `near ${city}`}: always what's on today, straight from them.
          </p>
          <div className="nt-sites">
            {net.browse.map((l) => (
              <a key={l.name} className="nt-site" href={l.url} target="_blank" rel="noreferrer" onPointerMove={spotlight}>
                <Logo site={hostOf(l.url)} name={l.name} size="lg" />
                <span className="nt-site__text">
                  <span className="nt-site__name">{l.name}</span>
                  <span className="nt-site__note">{l.note}</span>
                </span>
                <ArrowUpRight className="nt-site__arrow" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      ),
    });
    if (net.tips.length) {
      shelves.push({
        id: "net-tips",
        title: "Tips from these pages",
        tone: "clay",
        summary: net.tips[0]!.tip,
        index: "Tips",
        n: net.tips.length,
        body: (
          <ol className="kt-tips">
            {net.tips.map((t, i) => (
              <li key={i} className="kt-tip">
                <span className="kt-tip__n" aria-hidden>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="kt-tip__text">{t.tip}</p>
                  {t.source ? (
                    <a className="kt-tip__src" href={t.source.url} target="_blank" rel="noreferrer">
                      From {bare(t.source.site)}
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

  const indexed = shelves.filter((s) => s.n > 0);
  const stale = Boolean(net && !fresh && Date.now() - Date.parse(net.builtAt) > STALE_MS);

  return (
    <MotionConfig reducedMotion="user">
      <div className="cc-study cc-kit cc-net space-y-5">
        <CoachNotConnected />

        <header className="st-head">
          <div>
            <p className="st-label">
              For {field}
              {level ? ` · ${level}` : ""}
            </p>
            <h2 className="st-h mt-2 text-[clamp(26px,3vw,34px)] leading-[1.1]">{online ? "Online" : `Near ${city}`}</h2>
            {net && (
              <p className="st-small mt-2">
                {fresh ? "Just looked" : savedAgo(net.builtAt)}
                {net.gapsFrom === "guidance" ? ", with the gaps in your Guidance read in mind" : ""}.
              </p>
            )}
          </div>
          {net && net.events.length + net.online.length + net.groups.length + groupsToJoin.length > 0 && (
            <div className="st-tallies">
              {!online && (
                <div className="st-tally st-tone-wheat">
                  <p className="st-tally__n">{net.events.length}</p>
                  <p className="st-tally__label">coming up</p>
                </div>
              )}
              {(online || net.online.length > 0) && (
                <div className="st-tally st-tone-cobalt">
                  <p className="st-tally__n">{net.online.length}</p>
                  <p className="st-tally__label">online</p>
                </div>
              )}
              {net.groups.length > 0 && (
                <div className="st-tally st-tone-sage">
                  <p className="st-tally__n">{net.groups.length}</p>
                  <p className="st-tally__label">{net.groups.length === 1 ? "group" : "groups"}</p>
                </div>
              )}
              {groupsToJoin.length > 0 && (
                <div className="st-tally st-tone-clay">
                  <p className="st-tally__n">{groupsToJoin.length}</p>
                  <p className="st-tally__label">to join</p>
                </div>
              )}
            </div>
          )}
        </header>

        {(net || building || failure || (CAREER_COACH_AVAILABLE && !reading)) && (
          <div className="kt-bar">
            {indexed.length > 1 ? (
              <nav className="kt-index" aria-label="On this page">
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
              <button type="button" className="cc-action cc-action--ghost cc-action--sm shrink-0" onClick={lookAgain} disabled={building}>
                {building ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden />}
                {building ? "Looking…" : net ? "Look again" : failure ? "Try again" : "Find events"}
              </button>
            )}
          </div>
        )}

        {stale && !building && (
          <p className="st-note">
            Put together {savedAgo(net!.builtAt).replace(/^Saved /, "")}, so newer events may be missing.{" "}
            <button type="button" className="st-textbtn" onClick={lookAgain}>
              Look again
            </button>
          </p>
        )}
        {net?.pickedBy === "ranked" && (
          <p className="st-note st-note--warn">
            In the search engine's order: the coach couldn't review these this time, so there's no line on why. Look again to try once more.
          </p>
        )}
        {failure && <p className="st-note st-note--warn">{failure}</p>}
        {net?.pickedBy === "none" && !building && (
          <p className="st-note st-note--warn">
            Nothing turned up {online ? "online" : `near ${city}`} this time{net.reason ? ` (${net.reason})` : ""}. Each site's own search is below.
          </p>
        )}
        {!net && !building && !failure && !reading && CAREER_COACH_AVAILABLE && <p className="st-note">Nothing found {online ? "online" : `near ${city}`} yet.</p>}

        {building && !net && <Looking field={field} city={city} />}

        {!CAREER_COACH_AVAILABLE && <p className="st-small">Networking needs the career coach.</p>}

        {shelves.map((s, i) => (
          <NotebookSection key={s.id} id={s.id} n={String(i + 1).padStart(2, "0")} title={s.title} tone={s.tone} summary={s.summary} openSignal={signals[s.id]}>
            <div className="pt-4">{s.body}</div>
          </NotebookSection>
        ))}
      </div>
    </MotionConfig>
  );
}

function Looking({ field, city }: { field: string; city: string }) {
  const online = city === ONLINE;
  return (
    <div className="kt-building nt-looking" role="status" aria-live="polite">
      <div className="kt-building__head">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <p className="kt-building__title">Looking for events {online ? "online" : `near ${city}`}</p>
      </div>
      <ol className="kt-building__steps">
        <li>{online ? "Searching for webinars and online events" : "Searching Meetup, Eventbrite, Humanitix, TryBooking and more"} for the next two months</li>
        <li>Finding the bodies and groups that run events for {field}</li>
        <li>Reading each date and place from the listing, and leaving out what's passed</li>
        <li>The coach picks what's worth your time and says why</li>
      </ol>
      <p className="st-small">About half a minute. You can open another page meanwhile; it carries on.</p>
      <div className="nt-looking__rows" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="nt-looking__ticket">
            <span />
            <span />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Groups to join: the coach's picks, then each platform's own search, which is always there. */
function GroupsToJoin({
  field,
  city,
  join,
}: {
  field: string;
  city: string;
  join: { result: Communities | null; building: boolean; failure: string | null; reading: boolean };
}) {
  const online = city === ONLINE;
  const groups = join.result?.groups ?? [];
  return (
    <div className="space-y-5">
      {groups.length > 0 && (
        <div className="nt-groups">
          {groups.map((g) => (
            <CommunityCard key={g.url} group={g} city={city} />
          ))}
        </div>
      )}
      {join.building && groups.length === 0 && (
        <p className="st-note nt-join__looking" role="status" aria-live="polite">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
          Looking for Facebook groups, subreddits and LinkedIn groups for {field} {online ? "in Australia" : `near ${city}`}…
        </p>
      )}
      {join.result?.pickedBy === "ranked" && (
        <p className="st-note st-note--warn">In the search engine's order: the coach couldn't review these this time, so there's no line on why.</p>
      )}
      {join.failure && <p className="st-note st-note--warn">{join.failure}</p>}
      {join.result?.pickedBy === "none" && !join.building && (
        <p className="st-note">
          No groups for {field} turned up {online ? "online" : `near ${city}`} this time{join.result.reason ? ` (${join.result.reason})` : ""}.
          Each site's own search is below.
        </p>
      )}
      <div className="space-y-3">
        <p className="st-small">
          {groups.length ? "More on each site" : "Each site's own search"}, for {field} {online ? "in Australia" : `near ${city}`}. Facebook and
          LinkedIn ask you to sign in first.
        </p>
        <div className="nt-sites">
          {groupSearches(field, city).map((l) => (
            <a key={l.name} className="nt-site" href={l.url} target="_blank" rel="noreferrer" onPointerMove={spotlight}>
              <Logo site={l.site} name={l.name} size="lg" />
              <span className="nt-site__text">
                <span className="nt-site__name">{l.name}</span>
                <span className="nt-site__note">{l.note}</span>
              </span>
              <ArrowUpRight className="nt-site__arrow" aria-hidden />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
