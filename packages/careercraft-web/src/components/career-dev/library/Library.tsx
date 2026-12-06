/**
 * Learning → Resources as a small library: a pinned card with one pick per
 * gap, one bookcase for everything in the kit (Now, Next and Later shelves),
 * Fay at the desk saying what to do next, a pile of what's finished, and an
 * item taken off the shelf opening as a two-page spread (Spread.tsx).
 *
 * Progress is the learner's own list (Save, Started, Done, by link), shown
 * straight away when they click and put back if the save fails. What each
 * thing looks like comes from items.ts.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";

import { Fay } from "@/features/assistant/Fay";
import { ResourceProgress } from "@/features/interview/components/ResourceProgress";
import type { MyResource, ResourceStatus } from "@/features/interview/lib/practiceData";
import type { KitWhen, ResourceKit } from "@/lib/careerCoach";
import {
  gapColor,
  KIND_LABEL,
  WHEN_LABEL,
  costLabel,
  libraryItems,
  linkKey,
  nextLine,
  openLine,
  spotLine,
  statusLine,
  type FayLine,
  type LibItem,
  type SpineKind,
} from "./items";
import { Spread, type CardDates } from "./Spread";
import "./library.css";

const ROWS: KitWhen[] = ["now", "next", "later"];
const EMPTY_ROW: Record<KitWhen, string> = { now: "All done for now.", next: "Nothing next yet.", later: "Nothing for later yet." };

function severityTone(level: string): string {
  const l = level.toLowerCase();
  if (l === "critical" || l === "high") return "clay";
  if (l === "important" || l === "medium") return "wheat";
  return "cobalt";
}
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

type Local = { status: ResourceStatus | undefined; at: string };
/** One of Fay's lines; a tip keeps the page it came from. */
type Said = FayLine & { source?: { url: string; site: string } };
type Just = { id: string; k: ResourceStatus | "open" } | null;

const Tick = ({ just }: { just: boolean }) => (
  <svg className={`lb-tick${just ? " just" : ""}`} viewBox="0 0 24 24" role="img" aria-label="Finished">
    <path d="M4 12.5 L9.5 18 L20 6" />
  </svg>
);

const Plant = () => (
  <span className="lb-plant" aria-hidden>
    <span className="leaves">
      <span className="lf" />
      <span className="lf" />
      <span className="lf" />
    </span>
    <span className="rim" />
    <span className="pot" />
  </span>
);

export function Library({
  kit,
  mine,
  plate,
  city,
  onDrill,
  onGuidance,
  onProgress,
}: {
  kit: ResourceKit;
  mine: MyResource[];
  /** On the case's brass plate: the job and level. */
  plate: string;
  /** Where Networking would open, for its sticky note. */
  city: string | null;
  onDrill?: (skill: string) => void;
  onGuidance: () => void;
  /** How many of the gaps card's picks are finished, for the ring at the top of the page. */
  onProgress?: (progress: { done: number; total: number }) => void;
}) {
  const items = useMemo(() => libraryItems(kit), [kit]);
  const byId = useMemo(() => new Map(items.map((x) => [x.id, x])), [items]);
  const mineById = useMemo(() => new Map(mine.map((r) => [linkKey(r.url), r])), [mine]);
  const gapNames = kit.gaps.map((g) => g.gap);

  // What they've clicked on this visit, until their list catches up.
  const [local, setLocal] = useState<Record<string, Local>>({});
  useEffect(() => {
    setLocal((cur) => {
      const left = Object.fromEntries(Object.entries(cur).filter(([id, l]) => mineById.get(id)?.status !== l.status));
      return Object.keys(left).length === Object.keys(cur).length ? cur : left;
    });
  }, [mineById]);
  const statusOf = useCallback(
    (id: string): ResourceStatus | undefined => (id in local ? local[id]!.status : mineById.get(id)?.status),
    [local, mineById],
  );

  const [open, setOpen] = useState<string | null>(null);
  const [spot, setSpot] = useState(0);
  const [fay, setFay] = useState<Said | null>(null);
  const [fayBeat, setFayBeat] = useState(0);
  const [hop, setHop] = useState(0);
  const [poke, setPoke] = useState(0);
  const [tipAt, setTipAt] = useState(0);
  const [just, setJust] = useState<Just>(null);
  const [entering, setEntering] = useState(true);
  const spreadRef = useRef<HTMLElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const spineRefs = useRef(new Map<string, HTMLButtonElement>());

  // Books shelve themselves when a kit arrives (and again after a refresh).
  useEffect(() => {
    setEntering(true);
    const t = window.setTimeout(() => setEntering(false), 1900);
    return () => window.clearTimeout(t);
  }, [kit.builtAt]);
  useEffect(() => {
    if (!just) return;
    const t = window.setTimeout(() => setJust(null), 1000);
    return () => window.clearTimeout(t);
  }, [just]);

  const gapPicks = items.filter((x) => x.gapPick).sort((a, b) => a.gapPick! - b.gapPick!);
  const done = gapPicks.filter((x) => statusOf(x.id) === "completed").length;
  const next = gapPicks.find((x) => statusOf(x.id) !== "completed") ?? null;
  const line: Said = fay ?? nextLine(next, gapPicks.length, kit.gaps.length === 0);
  useEffect(() => {
    onProgress?.({ done, total: gapPicks.length });
  }, [done, gapPicks.length, onProgress]);
  const say = (l: Said | null) => {
    setFay(l);
    setFayBeat((n) => n + 1);
  };

  const changed = (item: LibItem, status: ResourceStatus | undefined, reverted = false) => {
    const at = new Date().toISOString();
    setLocal((cur) => ({ ...cur, [item.id]: { status, at } }));
    // A save that failed goes back quietly: its own message says so.
    if (reverted) return say(null);
    if (status) setJust({ id: item.id, k: status });
    const allDone = gapPicks.every((x) => (x.id === item.id ? status === "completed" : statusOf(x.id) === "completed"));
    say(statusLine(item, status, allDone, gapPicks.length));
    if (status === "completed") setHop((n) => n + 1);
  };

  const scrollTo = (el: Element | null) =>
    el?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });

  const toggle = (id: string) => {
    const opening = open !== id;
    setOpen(opening ? id : null);
    const item = byId.get(id);
    if (opening && item) {
      setJust({ id, k: "open" });
      say(openLine(item, statusOf(id)));
      requestAnimationFrame(() => {
        spreadRef.current?.focus({ preventScroll: true });
        scrollTo(spreadRef.current);
      });
    } else {
      say(null);
    }
  };
  const close = () => {
    const was = open;
    setOpen(null);
    say(null);
    if (was) requestAnimationFrame(() => spineRefs.current.get(was)?.focus());
  };
  const toggleSpot = (gap: number) => {
    const on = spot !== gap;
    setSpot(on ? gap : 0);
    say(on ? spotLine(gap, items.filter((x) => x.gaps.includes(gap)).length) : null);
    if (on) requestAnimationFrame(() => scrollTo(caseRef.current));
  };
  const tips = kit.tips;
  const askFay = () => {
    setPoke((n) => n + 1);
    if (!tips.length) return;
    const t = tips[tipAt % tips.length]!;
    setTipAt((n) => n + 1);
    say({ mood: "think", text: t.tip, ...(t.source && { source: { url: t.source.url, site: t.source.site.replace(/^www\./, "") } }) });
  };

  const dates = (id: string): CardDates => {
    const status = statusOf(id);
    if (!status) return {};
    const m = mineById.get(id);
    const l = local[id];
    const fresh = l && l.status === status ? l.at : undefined;
    return {
      saved: m?.createdAt ?? l?.at,
      ...((status === "in_progress" || status === "completed") && { started: m?.startedAt ?? (l?.status === "in_progress" ? l.at : undefined) }),
      ...(status === "completed" && { finished: (m?.status === "completed" ? m.completedAt : null) ?? fresh }),
    };
  };

  const finished = items
    .filter((x) => statusOf(x.id) === "completed")
    .sort((a, b) => (dates(a.id).finished ?? "").localeCompare(dates(b.id).finished ?? ""));
  const openItem = open ? byId.get(open) : undefined;
  const kinds = (["book", "course", "guide", "practice", "official", "docs", "australian"] as SpineKind[]).filter((k) => items.some((x) => x.kind === k));
  // Now always shows (it says when it's all done); Next and Later only when they hold something.
  const rows = ROWS.filter((w) => w === "now" || items.some((x) => x.when === w && statusOf(x.id) !== "completed"));
  const progress = (item: LibItem) => (
    <ResourceProgress
      resource={{ url: item.url, title: item.title, provider: item.by, skill: item.skill }}
      status={statusOf(item.id)}
      rating={mineById.get(item.id)?.rating ?? null}
      onChange={(s, reverted) => changed(item, s, reverted)}
    />
  );

  const spine = (x: LibItem, i: number) => {
    const status = statusOf(x.id);
    const lit = spot > 0 && x.gaps.includes(spot);
    const perRow = Math.max(1, Math.floor((x.look.w - 4) / 16));
    const stickerRows = Math.ceil(x.gaps.length / perRow);
    const booklet = x.kind === "australian" || x.kind === "official";
    const gt = booklet ? 16 : 7;
    const tt = x.gaps.length ? gt + stickerRows * 16 + 4 : booklet ? 18 : 10;
    const cost = costLabel(x.cost, x.kind);
    const label = [
      x.title,
      KIND_LABEL[x.kind],
      cost,
      status === "in_progress" ? "started" : status === "saved" ? "saved" : null,
      x.gaps.length ? `for gap ${x.gaps.join(" and ")}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <button
        key={x.id}
        ref={(el) => {
          if (el) spineRefs.current.set(x.id, el);
          else spineRefs.current.delete(x.id);
        }}
        type="button"
        className={`lb-sp k-${x.kind}${x.look.dark ? " dark" : ""}${open === x.id ? " out" : ""}${lit ? " lit" : ""}`}
        aria-expanded={open === x.id}
        aria-controls={open === x.id ? "lb-spread" : undefined}
        aria-label={label}
        title={x.title}
        onClick={() => toggle(x.id)}
        style={
          {
            "--w": `${x.look.w}px`,
            "--h": `${Math.round(x.look.h * 0.92)}px`,
            "--c": x.look.color,
            "--tt": `${tt}px`,
            "--gt": `${gt}px`,
            "--i": i,
            "--glow": lit ? gapColor(spot) : "transparent",
          } as CSSProperties
        }
      >
        {x.gaps.length > 0 && (
          <span className="lb-gsts" aria-hidden>
            {x.gaps.map((n) => (
              <span key={n} className="lb-gst" style={{ "--g": gapColor(n) } as CSSProperties}>
                {n}
              </span>
            ))}
          </span>
        )}
        {status === "in_progress" && <span className="lb-bm" aria-hidden />}
        {next?.id === x.id && (
          <span className="lb-stag" aria-hidden>
            Start here
          </span>
        )}
        <span className="lb-stt" aria-hidden>
          <span>{x.look.text}</span>
        </span>
        <span className="lb-cn" aria-hidden>
          {x.look.label.map((l, j) => (
            <span key={j} className="block">
              {l}
            </span>
          ))}
        </span>
      </button>
    );
  };

  let shelved = 0;
  return (
    <div className={`grid gap-[18px]${entering ? " lb-enter" : ""}`}>
      {kit.gaps.length > 0 && (
        <section className="lb-icard" aria-labelledby="lb-icard-title">
          <span className="lb-pin" aria-hidden />
          <h3 id="lb-icard-title" className="lb-icard__title">
            Close your gaps
          </h3>
          <p className="lb-icard__sub">
            {kit.gapsFrom === "guidance" ? (
              <>
                From your latest Guidance read, most serious first.{" "}
                <button type="button" onClick={onGuidance}>
                  Open Guidance
                </button>
              </>
            ) : (
              <>
                From your weakest tested skills.{" "}
                <button type="button" onClick={onGuidance}>
                  Get a Guidance read
                </button>{" "}
                for gaps beyond skills.
              </>
            )}
          </p>
          <ol className="lb-ilist">
            {kit.gaps.map((g, i) => {
              const n = i + 1;
              const pick = gapPicks.find((x) => x.gapPick === n);
              const status = pick ? statusOf(pick.id) : undefined;
              const cost = pick ? costLabel(pick.cost, pick.kind) : null;
              return (
                <li
                  key={`${g.gap}-${i}`}
                  className={`lb-iline${pick && just?.id === pick.id && just.k === "in_progress" ? " just-started" : ""}`}
                  data-status={status ?? ""}
                  style={{ "--g": gapColor(i + 1) } as CSSProperties}
                >
                  <span className="lb-gs" aria-hidden>
                    {n}
                  </span>
                  <p className="lb-iname">
                    <span className="lb-u">{g.gap}</span>
                    {g.severity && <span className={`st-pill st-tone-${severityTone(g.severity)}`}>{sentence(g.severity)}</span>}
                    {status === "completed" && <Tick just={just?.id === pick?.id && just?.k === "completed"} />}
                    {pick && next?.id === pick.id && (
                      <span className="lb-redpen" aria-hidden>
                        ← start here
                      </span>
                    )}
                  </p>
                  {pick ? (
                    <>
                      <p className="lb-ipick">
                        <span className="lb-mspine" style={{ "--c": pick.look.color } as CSSProperties} aria-hidden />
                        <span className="min-w-0">
                          <a href={pick.url} target="_blank" rel="noreferrer">
                            {pick.title}
                          </a>{" "}
                          <span className="lb-imeta">{[pick.by, pick.effort, cost].filter(Boolean).join(" · ")}</span>
                        </span>
                      </p>
                      {pick.why && (
                        <p className="lb-iwhy">
                          <b>Why you:</b> {pick.why}
                        </p>
                      )}
                      <div className="lb-iacts">
                        <button type="button" className="lb-spot" aria-pressed={spot === n} onClick={() => toggleSpot(n)}>
                          Show on the shelf
                        </button>
                        {progress(pick)}
                        {g.skill && onDrill && (
                          <button
                            type="button"
                            className={`cc-action cc-action--sm ${status === "completed" ? "" : "cc-action--ghost"}`}
                            onClick={() => onDrill(g.skill!)}
                          >
                            {status === "completed" ? "Drill it to check" : "Drill it"}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="lb-inone">
                      Nothing good enough turned up for this one this time.
                      {g.fix && <> Fastest fix: {g.fix}</>}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="lb-lib">
        <div className="lb-case" ref={caseRef}>
          <span className="lb-plate">{plate}</span>
          {rows.map((w, r) => {
            const on = items.filter((x) => x.when === w && statusOf(x.id) !== "completed");
            return (
              <div key={w} className="lb-row">
                <span className="lb-rtag">{WHEN_LABEL[w]}</span>
                <div className={`lb-books${spot ? " spotting" : ""}`} role="group" aria-label={`${WHEN_LABEL[w]} shelf`}>
                  {on.map((x) => spine(x, shelved++))}
                  {!on.length && <span className="lb-empty">{EMPTY_ROW[w]}</span>}
                  {r === rows.length - 1 ? <Plant /> : on.length > 0 && <span className="lb-bend" aria-hidden />}
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lb-side" aria-label="Fay, your finished pile and where to go next">
          <div className="lb-fay">
            <p key={fayBeat} className={`lb-bubble${fayBeat ? " just" : ""}`} aria-live="polite">
              <span className="lb-bubble__who">Fay</span>
              {line.text}
              {line.source && (
                <>
                  {" "}
                  <a href={line.source.url} target="_blank" rel="noreferrer">
                    From {line.source.site}
                  </a>
                </>
              )}
            </p>
            <button
              type="button"
              className="lb-fay__btn"
              onClick={askFay}
              aria-label={tips.length ? "Ask Fay for a tip" : "Fay"}
            >
              <Fay mood={line.mood} hop={hop} poke={poke} size={104} />
            </button>
            {tips.length > 0 && <p className="lb-fay__hint">Tap Fay for a tip</p>}
          </div>

          <div className="lb-pile">
            <p className="lb-pile__l">
              <span>Finished</span>
              <span>{finished.length}</span>
            </p>
            <div className="lb-stack">
              {finished.length ? (
                finished.map((x, i) => {
                  const lit = spot > 0 && x.gaps.includes(spot);
                  return (
                    <button
                      key={x.id}
                      type="button"
                      className={`lb-flat${x.look.dark ? " dark" : ""}${just?.id === x.id && just.k === "completed" ? " just" : ""}${lit ? " lit" : ""}`}
                      aria-label={`${x.title}, finished`}
                      aria-expanded={open === x.id}
                      onClick={() => toggle(x.id)}
                      ref={(el) => {
                        if (el) spineRefs.current.set(x.id, el);
                        else spineRefs.current.delete(x.id);
                      }}
                      style={
                        {
                          "--c": x.look.color,
                          "--fw": `${Math.round(x.look.h * 0.78)}px`,
                          "--fh": `${Math.max(16, Math.round(x.look.w * 0.62))}px`,
                          "--dx": `${i % 2 ? 7 : -5}px`,
                          "--rz": `${i % 2 ? 1.2 : -1}deg`,
                          "--glow": lit ? gapColor(spot) : "transparent",
                        } as CSSProperties
                      }
                    >
                      {x.look.text}
                    </button>
                  );
                })
              ) : (
                <p className="lb-pile__empty">Nothing finished yet.</p>
              )}
            </div>
          </div>

          <Link className="lb-sticky" to="/networking">
            {city ? `Meetups near ${city}?` : "Meetups for your job?"}
            <span>They're on Networking →</span>
          </Link>
          <Link className="lb-sticky lb-sticky--b" to="/interview-prep">
            An interview coming up?
            <span>Practise it in Interview Prep →</span>
          </Link>
        </aside>
      </div>

      <div className="lb-legend">
        {kinds.map((k) => (
          <span key={k} className="lg">
            <span className={`lb-ms m-${k}`} aria-hidden />
            {KIND_LABEL[k]}
          </span>
        ))}
        {kit.gaps.length > 0 && (
          <span className="lg">
            <span className="lb-gdot" aria-hidden />
            Stickers match your gaps
          </span>
        )}
        <span className="lg">Thicker takes longer</span>
      </div>

      {openItem && (
        <Spread
          key={openItem.id}
          ref={spreadRef}
          item={openItem}
          gapNames={gapNames}
          status={statusOf(openItem.id)}
          rating={mineById.get(openItem.id)?.rating ?? null}
          dates={dates(openItem.id)}
          justStamped={just?.id === openItem.id && just.k !== "open" ? just.k : undefined}
          opening={just?.id === openItem.id && just.k === "open"}
          onStatus={(s, reverted) => changed(openItem, s, reverted)}
          onClose={close}
        />
      )}
    </div>
  );
}
