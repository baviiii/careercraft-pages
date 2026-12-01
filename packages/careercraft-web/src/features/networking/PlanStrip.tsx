/**
 * Your plan, above the city's events: each event someone said they're going
 * to as a small stub, soonest first, and after the day a nudge to say how it
 * went. A stub torn off a ticket lands in the pocket by the heading
 * (StubFlights), which catches it, and only then does its count turn over.
 * Opening one shows the whole ticket (EventDetail) from the
 * plan, whichever city it's in, even once its day has gone. Home links here
 * with ?plan=<the event's link> to open one.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Ticket } from "lucide-react";

import { auToday, countdown, daysBetween, lastDayOf, MONTHS, utc } from "./dates";
import EventDetail from "./EventDetail";
import { toneOfEvent } from "./events";
import { LANDING, useArrivals, type Arrival } from "./flight";
import { phaseOf, usePlans, type EventPlan } from "./plans";

/** Days a settled plan stays on the strip: after its day, or after they said how it went. */
const KEEP_DAYS = 14;
const KEEP_MS = KEEP_DAYS * 86_400_000;

export default function PlanStrip({ field, level }: { field?: string; level?: string }) {
  const plans = usePlans();
  const today = useMemo(auToday, []);
  const [openUrl, setOpenUrl] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const asked = params.get("plan");

  // The open one stays while it's open, whatever its age: saying "I went" mustn't close it.
  const shown = useMemo(
    () =>
      (plans.data ?? []).filter(
        (p) =>
          phaseOf(p, today) !== "done" ||
          p.url === openUrl ||
          daysBetween(lastDayOf(p.event.when), today) <= KEEP_DAYS ||
          Date.now() - Date.parse(p.updatedAt) <= KEEP_MS,
      ),
    [plans.data, today, openUrl],
  );
  const opened = openUrl ? shown.findIndex((p) => p.url === openUrl) : -1;
  // While stubs are in the air the count holds what it said when the first took off (the
  // plan itself changes a moment later), and turns over when the last one is caught.
  // Each catch makes the pocket jump.
  const live = useRef(shown.length);
  useEffect(() => {
    live.current = shown.length;
  });
  const flying = useRef(0);
  const [held, setHeld] = useState<number | null>(null);
  const [caught, setCaught] = useState(0);
  useArrivals(
    useCallback((phase: Arrival) => {
      if (phase === "bound") {
        flying.current += 1;
        setHeld((h) => h ?? live.current);
        return;
      }
      flying.current = Math.max(0, flying.current - 1);
      if (!flying.current) setHeld(null);
      setCaught((n) => n + 1);
    }, []),
  );
  const count = held ?? shown.length;

  // From Home: open that event once the plan has loaded, then drop the link's ?plan.
  useEffect(() => {
    if (!asked || !plans.isFetched) return;
    if (shown.some((p) => p.url === asked)) setOpenUrl(asked);
    const rest = new URLSearchParams(params);
    rest.delete("plan");
    setParams(rest, { replace: true });
  }, [asked, plans.isFetched, shown, params, setParams]);
  // Taken out of the plan while open: closed.
  useEffect(() => {
    if (openUrl && opened < 0 && plans.isFetched) setOpenUrl(null);
  }, [openUrl, opened, plans.isFetched]);

  // Signed out, still loading, or the plan couldn't be read: no strip.
  if (!plans.isSuccess) return null;

  const ahead = shown.filter((p) => phaseOf(p, today) === "ahead").length;
  const ask = shown.filter((p) => phaseOf(p, today) === "ask").length;
  const summary = [ahead > 0 && `${ahead} coming up`, ask > 0 && `${ask} to follow up`].filter(Boolean).join(" · ");

  const backTo = (e: { url: string }) =>
    document.querySelector<HTMLButtonElement>(`button[data-plan="${CSS.escape(e.url)}"]`)?.focus({ preventScroll: true });

  return (
    <MotionConfig reducedMotion="user">
      <section className="cc-study cc-net nt-plan" aria-label="Your plan">
        <div className="nt-plan__head">
          <motion.span
            key={caught}
            className="nt-plan__pocket"
            {...{ [LANDING]: "" }}
            initial={caught ? { scale: 1.25, rotate: -6 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 11 }}
          >
            {caught > 0 && <span className="nt-plan__ring" aria-hidden />}
            <Ticket className="h-4 w-4" aria-hidden />
            <span className="nt-plan__count">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.b
                  key={count}
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -16, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 30 }}
                >
                  {count}
                </motion.b>
              </AnimatePresence>
            </span>
          </motion.span>
          <div className="min-w-0">
            <p className="nt-plan__title">Your plan</p>
            <p className="nt-plan__sub">{summary || "Events you're going to"}</p>
          </div>
        </div>
        {shown.length > 0 ? (
          <ol className="nt-plan__list">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((p) => (
                <PlanStub key={p.url} plan={p} today={today} onOpen={() => setOpenUrl(p.url)} />
              ))}
            </AnimatePresence>
          </ol>
        ) : (
          <p className="nt-plan__empty">
            Press <b>I'm going</b> on an event to keep it here. Home reminds you when it's close, and afterwards the coach helps you write to the people you
            met.
          </p>
        )}
        <EventDetail
          events={shown.map((p) => p.event)}
          index={opened >= 0 ? opened : null}
          today={today}
          field={field}
          level={level}
          onIndex={(i) => setOpenUrl(shown[i]?.url ?? null)}
          onClose={() => setOpenUrl(null)}
          onClosed={backTo}
        />
      </section>
    </MotionConfig>
  );
}

function PlanStub({ plan, today, onOpen }: { plan: EventPlan; today: string; onOpen: () => void }) {
  const e = plan.event;
  const phase = phaseOf(plan, today);
  const d = utc(e.when.date);
  const met = plan.people.length;
  const sent = plan.people.filter((p) => p.sent).length;
  const where =
    phase === "ask"
      ? "How did it go?"
      : phase === "done"
        ? plan.status === "went"
          ? met
            ? sent
              ? `Went · ${sent} of ${met} ${met === 1 ? "note" : "notes"} sent`
              : `Went · met ${met}`
            : "Went"
          : "Missed"
        : (countdown(e.when, today) ?? e.when.label);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.6, y: -14 }}
      animate={{ opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 420, damping: 26, delay: 0.7 } }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.18 } }}
      transition={{ layout: { type: "spring", stiffness: 420, damping: 36 } }}
    >
      <button
        type="button"
        className={`nt-plan__stub st-tone-${phase === "ask" ? "clay" : toneOfEvent(e)}`}
        data-plan={plan.url}
        data-phase={phase}
        aria-haspopup="dialog"
        onClick={onOpen}
      >
        <span className="nt-plan__day" aria-hidden>
          {e.when.precision === "day" ? (
            <>
              <b>{d.getUTCDate()}</b>
              {MONTHS[d.getUTCMonth()]}
            </>
          ) : (
            <>
              <b className="nt-plan__mon">{MONTHS[d.getUTCMonth()]}</b>
              {d.getUTCFullYear()}
            </>
          )}
        </span>
        <span className="nt-plan__text">
          <span className="nt-plan__name">{e.title}</span>
          <span className="nt-plan__when">{where}</span>
        </span>
      </button>
    </motion.li>
  );
}
