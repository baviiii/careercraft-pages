/**
 * On Home, the nearest thing in Your plan (Networking): an event in the next
 * week, or one that's been and not yet followed up. It opens that event on
 * /networking (?plan=), where Get ready and the notes to the people met are.
 * Nothing in the plan that's close: nothing shown.
 */
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { auToday, countdown, daysBetween, lastDayOf, MONTHS, utc } from "./dates";
import { phaseOf, usePlans } from "./plans";
import "./reminder.css";

/** How far ahead Home looks, and how long after the day it keeps asking how it went. */
const AHEAD_DAYS = 7;
const ASK_DAYS = 21;

export default function PlanReminder() {
  const plans = usePlans();
  const navigate = useNavigate();
  const today = useMemo(auToday, []);

  const pick = useMemo(() => {
    const list = plans.data ?? [];
    const soon = list.find(
      (p) => phaseOf(p, today) === "ahead" && p.event.when.precision === "day" && daysBetween(today, p.event.when.date) <= AHEAD_DAYS,
    );
    if (soon) return { plan: soon, ask: false };
    // The most recent one still waiting to hear how it went.
    const ask = [...list].reverse().find((p) => phaseOf(p, today) === "ask" && daysBetween(lastDayOf(p.event.when), today) <= ASK_DAYS);
    return ask ? { plan: ask, ask: true } : null;
  }, [plans.data, today]);

  if (!pick) return null;
  const e = pick.plan.event;
  const d = utc(e.when.date);
  const when = pick.ask ? "How did it go?" : [countdown(e.when, today), e.when.time].filter(Boolean).join(" · ");

  return (
    <motion.button
      type="button"
      className={`nt-remind${pick.ask ? " nt-remind--ask" : ""}`}
      onClick={() => navigate(`/networking?plan=${encodeURIComponent(e.url)}`)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      <span className="nt-remind__stub" aria-hidden>
        <b>{e.when.precision === "day" ? d.getUTCDate() : MONTHS[d.getUTCMonth()]}</b>
        {e.when.precision === "day" ? MONTHS[d.getUTCMonth()] : d.getUTCFullYear()}
      </span>
      <span className="nt-remind__body">
        <span className="nt-remind__kicker">
          Your plan · {when}
        </span>
        <span className="nt-remind__title">{e.title}</span>
      </span>
      <span className="nt-remind__cta">
        {pick.ask ? "Write to the people you met" : "Get ready"}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </motion.button>
  );
}
