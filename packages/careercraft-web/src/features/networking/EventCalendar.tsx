/**
 * The events on a month calendar: each day with something on is marked, says
 * what's on when the pointer rests on it, and shows just its events when
 * clicked. Months run from this one to the last event's, a page at a time.
 */
import { useMemo, useState } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { NetEvent } from "@/lib/careerCoach";

import { longDate, monthName, nextMonth, utc } from "./dates";
import type { Tone } from "./hosts";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_MONTHS = 4;

const SLIDE = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 28 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -28 }),
};

const count = (n: number) => `${n} ${n === 1 ? "event" : "events"}`;

export default function EventCalendar({
  events,
  today,
  tone,
  day,
  onDay,
}: {
  events: NetEvent[];
  today: string;
  tone: Tone;
  day: string | null;
  onDay: (day: string | null) => void;
}) {
  const byDay = useMemo(() => {
    const m = new Map<string, NetEvent[]>();
    for (const e of events) if (e.when.precision === "day") m.set(e.when.date, [...(m.get(e.when.date) ?? []), e]);
    return m;
  }, [events]);

  const months = useMemo(() => {
    const last = events.reduce((m, e) => (e.when.date.slice(0, 7) > m ? e.when.date.slice(0, 7) : m), today.slice(0, 7));
    const out = [today.slice(0, 7)];
    while (out.length < MAX_MONTHS && out[out.length - 1]! < last) out.push(nextMonth(out[out.length - 1]!));
    return out;
  }, [events, today]);

  const soonest = events.find((e) => e.when.precision === "day")?.when.date.slice(0, 7);
  const [at, setAt] = useState(() => Math.max(0, soonest ? months.indexOf(soonest) : 0));
  const [dir, setDir] = useState(1);
  const page = Math.min(at, months.length - 1);
  const month = months[page]!;
  const move = (step: 1 | -1) => {
    setDir(step);
    setAt(page + step);
  };

  const first = utc(`${month}-01`);
  const blanks = (first.getUTCDay() + 6) % 7; // weeks start on Monday
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const sometime = events.filter((e) => e.when.precision === "month" && e.when.date.startsWith(month)).length;
  const onDays = [...byDay.keys()].filter((d) => d.startsWith(month)).length;

  return (
    <Tooltip.Provider delayDuration={120} skipDelayDuration={300}>
      <div className={`nt-cal st-tone-${tone}`}>
        <div className="nt-cal__head">
          <button type="button" className="nt-cal__nav" aria-label="Earlier month" onClick={() => move(-1)} disabled={page === 0}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p className="nt-cal__month" aria-live="polite">
            {monthName(month, today)}
          </p>
          <button type="button" className="nt-cal__nav" aria-label="Later month" onClick={() => move(1)} disabled={page === months.length - 1}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="nt-cal__week" aria-hidden>
          {WEEK.map((w) => (
            <span key={w}>{w.slice(0, 1)}</span>
          ))}
        </div>
        <div className="nt-cal__frame">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={month}
              className="nt-cal__grid"
              custom={dir}
              variants={SLIDE}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {Array.from({ length: blanks }, (_, i) => (
                <span key={`blank-${i}`} />
              ))}
              {Array.from({ length }, (_, i) => {
                const iso = `${month}-${String(i + 1).padStart(2, "0")}`;
                const list = byDay.get(iso);
                const cls = `nt-cal__day${iso < today ? " is-past" : ""}${iso === today ? " is-today" : ""}`;
                if (!list) {
                  return (
                    <span key={iso} className={cls}>
                      {i + 1}
                    </span>
                  );
                }
                return (
                  <Tooltip.Root key={iso}>
                    <Tooltip.Trigger asChild>
                      <button
                        type="button"
                        className={`${cls} is-on`}
                        aria-pressed={day === iso}
                        aria-label={`${longDate({ date: iso, precision: "day", label: "" })}: ${count(list.length)}`}
                        onClick={() => onDay(day === iso ? null : iso)}
                      >
                        {i + 1}
                        <span className="nt-cal__dots" aria-hidden>
                          {list.slice(0, 3).map((e) => (
                            <i key={e.url} />
                          ))}
                        </span>
                      </button>
                    </Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Content side="top" sideOffset={6} collisionPadding={12} className="cc-study cc-net nt-tip">
                        <p className="nt-tip__day">{longDate({ date: iso, precision: "day", label: "" })}</p>
                        <ul className="nt-tip__list">
                          {list.map((e) => (
                            <li key={e.url}>{e.title}</li>
                          ))}
                        </ul>
                        <Tooltip.Arrow className="nt-tip__arrow" width={12} height={6} />
                      </Tooltip.Content>
                    </Tooltip.Portal>
                  </Tooltip.Root>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="nt-cal__foot">
          {onDays ? (day ? "Click the day again to see them all." : "Click a marked day to see just its events.") : "Nothing with a day this month."}
          {sometime > 0 && ` Also ${count(sometime)} sometime this month.`}
        </p>
      </div>
    </Tooltip.Provider>
  );
}
