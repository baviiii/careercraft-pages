/**
 * One section's events: the calendar beside them, a chip per kind to narrow
 * them, and the tickets by month, soonest first. A ticket opens whole
 * (EventDetail), and closing it puts focus back on that ticket.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { X } from "lucide-react";

import type { NetEvent } from "@/lib/careerCoach";

import { countdown, longDate, monthName } from "./dates";
import EventCalendar from "./EventCalendar";
import EventDetail from "./EventDetail";
import { EVENT_KINDS } from "./events";
import { EventTicket } from "./EventTicket";
import type { Tone } from "./hosts";

export default function EventsShelf({
  events,
  today,
  city,
  field,
  level,
  tone,
  withCalendar,
}: {
  events: NetEvent[];
  today: string;
  city: string;
  /** The job and level, for Get ready on an open ticket. */
  field: string;
  level?: string;
  tone: Tone;
  withCalendar: boolean;
}) {
  const [pickedKind, setKind] = useState<string | null>(null);
  const [pickedDay, setDay] = useState<string | null>(null);
  // The open ticket, by its link: a new page of events (Look again) keeps it open if it's still there.
  const [openUrl, setOpenUrl] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const pill = useId();
  // Tickets arrive one after another the first time; after that, only new ones fade in.
  const arriving = useRef(true);
  useEffect(() => {
    const t = setTimeout(() => (arriving.current = false), 900);
    return () => clearTimeout(t);
  }, []);

  // A day or kind that a new page of events no longer has counts as none picked.
  const day = pickedDay && events.some((e) => e.when.precision === "day" && e.when.date === pickedDay) ? pickedDay : null;
  // The kinds on the day picked (or on every day), so each chip's count is what it would show.
  const onDay = useMemo(() => events.filter((e) => !day || (e.when.precision === "day" && e.when.date === day)), [events, day]);
  const kinds = useMemo(() => {
    const n = new Map<string, number>();
    for (const e of onDay) n.set(e.kind, (n.get(e.kind) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]);
  }, [onDay]);
  const kind = pickedKind && kinds.some(([k]) => k === pickedKind) ? pickedKind : null;
  const shown = useMemo(() => onDay.filter((e) => !kind || e.kind === kind), [onDay, kind]);
  const opened = openUrl ? shown.findIndex((e) => e.url === openUrl) : -1;
  // Gone from the new page: closed, and it won't spring open again if it comes back.
  useEffect(() => {
    if (openUrl && opened < 0) setOpenUrl(null);
  }, [openUrl, opened]);
  // Picking a day starts from all its kinds, so a kind it hasn't got can't leave the list empty.
  const pickDay = (d: string | null) => {
    setDay(d);
    setKind(null);
  };
  const months = useMemo(() => {
    const out: Array<[string, NetEvent[]]> = [];
    for (const e of shown) {
      const m = e.when.date.slice(0, 7);
      const last = out[out.length - 1];
      if (last?.[0] === m) last[1].push(e);
      else out.push([m, [e]]);
    }
    return out;
  }, [shown]);
  const nextUp = events.find((e) => countdown(e.when, today))?.url;
  const calendar = withCalendar && events.some((e) => e.when.precision === "day");

  const backTo = (e: NetEvent) => {
    const button = root.current?.querySelector<HTMLButtonElement>(`button[data-open="${CSS.escape(e.url)}"]`);
    button?.focus({ preventScroll: true });
    button?.closest("article")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  return (
    <div ref={root} className={`nt-shelf${calendar ? " nt-shelf--cal" : ""}`}>
      {calendar && <EventCalendar events={events} today={today} tone={tone} day={day} onDay={pickDay} />}
      <div className="nt-shelf__list">
        {(kinds.length > 1 || day) && (
          <div className="nt-filters" role="group" aria-label="Show">
            <Chip on={!kind} pill={pill} onClick={() => setKind(null)}>
              All <span>{onDay.length}</span>
            </Chip>
            {kinds.length > 1 &&
              kinds.map(([k, n]) => (
                <Chip key={k} on={kind === k} pill={pill} onClick={() => setKind(kind === k ? null : k)}>
                  {EVENT_KINDS[k]?.label ?? k} <span>{n}</span>
                </Chip>
              ))}
            {day && (
              <button
                type="button"
                className={`nt-filter nt-filter--day st-tone-${tone}`}
                aria-label={`${longDate({ date: day, precision: "day", label: "" })}: show every day`}
                onClick={() => pickDay(null)}
              >
                {longDate({ date: day, precision: "day", label: "" })}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        )}
        <LayoutGroup id={pill}>
          <AnimatePresence initial={false} mode="popLayout">
            {months.map(([month, list]) => (
              <motion.section
                key={month}
                layout
                className="nt-month"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <h4 className="nt-month__name">{monthName(month, today)}</h4>
                <ol className="nt-tickets">
                  <AnimatePresence mode="popLayout">
                    {list.map((e, i) => (
                      <motion.li
                        key={e.url}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ type: "spring", stiffness: 380, damping: 34, delay: arriving.current ? 0.08 + i * 0.06 : 0 }}
                      >
                        <EventTicket event={e} today={today} city={city} next={e.url === nextUp && !kind && !day} onOpen={() => setOpenUrl(e.url)} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ol>
              </motion.section>
            ))}
          </AnimatePresence>
        </LayoutGroup>
        {!shown.length && (
          <p className="st-note">
            Nothing {day ? "that day" : "of that kind"} here.{" "}
            <button
              type="button"
              className="st-textbtn"
              onClick={() => pickDay(null)}
            >
              Show them all
            </button>
          </p>
        )}
      </div>
      <EventDetail
        events={shown}
        index={opened >= 0 ? opened : null}
        today={today}
        city={city}
        field={field}
        level={level}
        onIndex={(i) => setOpenUrl(shown[i]?.url ?? null)}
        onClose={() => setOpenUrl(null)}
        onClosed={backTo}
      />
    </div>
  );
}

function Chip({ on, pill, onClick, children }: { on: boolean; pill: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="nt-filter" aria-pressed={on} onClick={onClick}>
      {on && <motion.span layoutId={`${pill}-pill`} className="nt-filter__pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
      {children}
    </button>
  );
}
