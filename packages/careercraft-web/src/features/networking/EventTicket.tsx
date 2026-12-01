/**
 * One event as a ticket: the day on the stub, what's on and why it suits the
 * learner on the rest. Resting the pointer on it shows what the listing itself
 * says; clicking it (or its title, from the keyboard) opens the whole ticket
 * (EventDetail). "I'm going" puts it in Your plan, and stamps the stub.
 */
import { useRef, useState, type MouseEvent } from "react";
import * as HoverCard from "@radix-ui/react-hover-card";
import { ArrowUpRight, CalendarCheck, CalendarPlus } from "lucide-react";

import type { NetEvent } from "@/lib/careerCoach";

import { addToCalendar } from "./calendar";
import { countdown, longDate, MONTHS, utc, weekdayOf } from "./dates";
import { kindOf, spotlight, toneOfEvent, useDone } from "./events";
import { GoingButton, GoingStamp } from "./GoingButton";
import { bare, platformOf } from "./hosts";
import { Logo, TrackedPill } from "./marks";
import { trackedIn, useTrackedCompanies } from "./tracked";

/** The stub: the day on a desk-calendar page, or the month when that's all that's known. */
export function DateStub({ when }: { when: NetEvent["when"] }) {
  const d = utc(when.date);
  return (
    <span className="nt-stub" aria-hidden>
      {when.precision === "day" ? (
        <>
          <span className="nt-stub__top">{weekdayOf(when.date)}</span>
          <span className="nt-stub__day">{d.getUTCDate()}</span>
          <span className="nt-stub__mon">{MONTHS[d.getUTCMonth()]}</span>
        </>
      ) : (
        <>
          <span className="nt-stub__top">{d.getUTCFullYear()}</span>
          <span className="nt-stub__day nt-stub__day--month">{MONTHS[d.getUTCMonth()]}</span>
          <span className="nt-stub__mon">Sometime</span>
        </>
      )}
    </span>
  );
}

/** "Add to calendar": the file downloads, and the button says so. */
export function CalendarButton({ event }: { event: NetEvent }) {
  const [done, flash] = useDone();
  return (
    <button
      type="button"
      className={`nt-act${done ? " is-done" : ""}`}
      onClick={() => {
        addToCalendar(event);
        flash();
      }}
    >
      {done ? <CalendarCheck className="nt-act__icon nt-pop" aria-hidden /> : <CalendarPlus className="nt-act__icon" aria-hidden />}
      <span className="nt-act__label" aria-live="polite">
        {done ? "Downloaded" : "Add to calendar"}
      </span>
    </button>
  );
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export function EventTicket({
  event: e,
  today,
  city,
  next = false,
  onOpen,
}: {
  event: NetEvent;
  today: string;
  city: string;
  next?: boolean;
  onOpen: () => void;
}) {
  const [peek, setPeek] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const stub = useRef<HTMLDivElement>(null);
  const tracked = trackedIn(e, useTrackedCompanies().data);
  const kind = kindOf(e);
  const tone = toneOfEvent(e);
  const soon = countdown(e.when, today);
  const host = platformOf(e.site) ?? bare(e.site);

  // Anywhere on the ticket but its links and buttons opens it; so does its title.
  const open = (ev: MouseEvent<HTMLElement>) => {
    if ((ev.target as HTMLElement).closest("a, button:not(.nt-ticket__open)")) return;
    const r = ev.currentTarget.getBoundingClientRect();
    // From the pointer, or from the middle when it was the keyboard.
    const x = ev.detail ? ev.clientX - r.left : r.width / 2;
    const y = ev.detail ? ev.clientY - r.top : r.height / 2;
    setRipples((rs) => [...rs.slice(-2), { id: ev.timeStamp, x, y }]);
    setPeek(false);
    onOpen();
  };

  const ticket = (
    <article
      className={`nt-ticket st-tone-${tone}`}
      data-soon={soon === "Today" || soon === "Tomorrow" ? "" : undefined}
      onClick={open}
      onPointerMove={spotlight}
      // Focus from the keyboard goes to the title, which opens the whole ticket; the note is for the mouse.
      onFocus={(ev) => ev.preventDefault()}
      onBlur={(ev) => ev.preventDefault()}
    >
      <div className="nt-ticket__stub" ref={stub}>
        <DateStub when={e.when} />
        <GoingStamp url={e.url} />
      </div>
      <div className="nt-ticket__body">
        <div className="nt-ticket__top">
          <Logo site={e.site} name={host} />
          <p className="nt-ticket__meta">
            <span className="sr-only">{longDate(e.when)}. </span>
            {e.when.time && <span className="nt-ticket__time">{e.when.time}</span>}
            <span>{host}</span>
          </p>
          {soon && (
            <span className="nt-soon">
              {next && <b>Next up</b>}
              {soon}
            </span>
          )}
        </div>
        <h4 className="nt-ticket__title">
          <button type="button" className="nt-ticket__open" data-open={e.url} aria-haspopup="dialog">
            <span>{e.title}</span>
          </button>
        </h4>
        {e.why && <p className="nt-ticket__why">{e.why}</p>}
        <div className="nt-ticket__foot">
          <span className={`st-pill st-tone-${kind.tone}`}>{kind.label}</span>
          {e.online && <span className="st-pill st-tone-cobalt">Online</span>}
          {tracked && <TrackedPill company={tracked} />}
          <span className="nt-ticket__acts">
            <GoingButton event={e} city={city} stub={() => stub.current} />
            {e.when.precision === "day" && <CalendarButton event={e} />}
            <a className="nt-act" href={e.url} target="_blank" rel="noreferrer">
              <span className="nt-act__label">Event page</span> <ArrowUpRight className="nt-act__icon" aria-hidden />
            </a>
          </span>
        </div>
      </div>
      {ripples.map((r) => (
        <span
          key={r.id}
          className="nt-ripple"
          style={{ left: r.x, top: r.y }}
          onAnimationEnd={() => setRipples((rs) => rs.filter((x) => x.id !== r.id))}
          aria-hidden
        />
      ))}
    </article>
  );

  if (!e.about) return ticket;
  return (
    <HoverCard.Root open={peek} onOpenChange={setPeek} openDelay={450} closeDelay={80}>
      <HoverCard.Trigger asChild>{ticket}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content side="top" align="end" sideOffset={10} collisionPadding={16} className="cc-study cc-net nt-peek">
          <div className={`nt-peek__card st-tone-${tone}`}>
            <p className="nt-peek__label">
              <Logo site={e.site} name={host} size="sm" />
              From the listing on {bare(e.site)}
            </p>
            <p className="nt-peek__text">{e.about}</p>
            <p className="nt-peek__hint">Click the ticket for everything</p>
          </div>
          <HoverCard.Arrow className="nt-peek__arrow" width={18} height={9} />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
