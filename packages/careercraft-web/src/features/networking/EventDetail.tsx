/**
 * The whole ticket, over the page: the day, who's running it, why it suits the
 * learner, what the listing says, and every way to act on it (the event page,
 * Going, a calendar, a link to send). Before the day it offers Get ready
 * (EventPrep); after it, for an event in the plan, How did it go (FollowUp).
 * The events either side are a button, an arrow key or (on a phone) a swipe
 * away. On a phone it rises from the bottom.
 */
import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ArrowUpRight, BriefcaseBusiness, Check, ChevronLeft, ChevronRight, Link2, MapPin, Share2, X } from "lucide-react";

import type { NetEvent } from "@/lib/careerCoach";

import { googleCalendarUrl } from "./calendar";
import { countdown, longDate, passed } from "./dates";
import EventPrep from "./EventPrep";
import { kindOf, toneOfEvent, useDone } from "./events";
import { CalendarButton, DateStub } from "./EventTicket";
import FollowUp from "./FollowUp";
import { GoingButton, GoingStamp } from "./GoingButton";
import { bare, platformOf } from "./hosts";
import { Logo } from "./marks";
import { usePlans } from "./plans";
import { trackedIn, trackedLine, useTrackedCompanies } from "./tracked";

const SLIDE = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -48 }),
};

const matches = (query: string) => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;

export default function EventDetail({
  events,
  index,
  today,
  city,
  field,
  level,
  onIndex,
  onClose,
  onClosed,
}: {
  /** An event from the plan brings the city it was found for. */
  events: Array<NetEvent & { city?: string }>;
  index: number | null;
  today: string;
  /** The page's city, for events that don't bring their own. */
  city?: string;
  /** The job and level, for Get ready and the follow-up notes. */
  field?: string;
  level?: string;
  onIndex: (i: number) => void;
  onClose: () => void;
  /** After it has gone, with the event it last showed: for focus to go back to that ticket. */
  onClosed?: (e: NetEvent) => void;
}) {
  const e = index === null ? undefined : events[index];
  const last = useRef<NetEvent | undefined>(e);
  if (e) last.current = e;
  const panel = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState(1);
  const sheet = matches("(max-width: 640px)");
  const swipe = matches("(pointer: coarse)");

  const go = (step: 1 | -1) => {
    if (index === null) return;
    const to = index + step;
    if (to < 0 || to >= events.length) return;
    setDir(step);
    onIndex(to);
  };
  const swiped = (info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -480) go(1);
    else if (info.offset.x > 70 || info.velocity.x > 480) go(-1);
  };

  return (
    <Dialog.Root open={Boolean(e)} onOpenChange={(open) => !open && onClose()}>
      <AnimatePresence>
        {e && index !== null && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="nt-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              onOpenAutoFocus={(ev) => {
                // The panel itself, so no button wears a focus ring until Tab is pressed.
                ev.preventDefault();
                panel.current?.focus();
              }}
              onCloseAutoFocus={(ev) => {
                ev.preventDefault();
                if (last.current) onClosed?.(last.current);
              }}
              onKeyDown={(k) => {
                if (k.key === "ArrowRight") go(1);
                else if (k.key === "ArrowLeft") go(-1);
              }}
            >
              <motion.div
                ref={panel}
                tabIndex={-1}
                className={`cc-study cc-kit cc-net nt-detail${sheet ? " nt-detail--sheet" : ""}`}
                initial={sheet ? { y: "100%" } : { opacity: 0, y: 44, scale: 0.95 }}
                animate={sheet ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
                exit={sheet ? { y: "100%" } : { opacity: 0, y: 28, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              >
                <AnimatePresence mode="wait" initial={false} custom={dir}>
                  <motion.div
                    key={e.url}
                    custom={dir}
                    variants={SLIDE}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
                    drag={swipe && events.length > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.45}
                    onDragEnd={(_, info) => swiped(info)}
                  >
                    <Ticket event={e} today={today} city={city} field={field} level={level} />
                  </motion.div>
                </AnimatePresence>
                {events.length > 1 && (
                  <nav className="nt-detail__nav" aria-label="The other events">
                    <button type="button" onClick={() => go(-1)} disabled={index === 0}>
                      <ChevronLeft className="h-4 w-4" aria-hidden /> Earlier
                    </button>
                    <span aria-live="polite">
                      {index + 1} of {events.length}
                    </span>
                    <button type="button" onClick={() => go(1)} disabled={index === events.length - 1}>
                      Later <ChevronRight className="h-4 w-4" aria-hidden />
                    </button>
                  </nav>
                )}
                <Dialog.Close className="nt-detail__close" aria-label="Close">
                  <X className="h-4 w-4" aria-hidden />
                </Dialog.Close>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function Ticket({
  event: e,
  today,
  city: pageCity = "",
  field,
  level,
}: {
  event: NetEvent & { city?: string };
  today: string;
  city?: string;
  field?: string;
  level?: string;
}) {
  const stub = useRef<HTMLDivElement>(null);
  const plan = usePlans().data?.find((p) => p.url === e.url);
  const tracked = trackedIn(e, useTrackedCompanies().data);
  const city = e.city || pageCity;
  const kind = kindOf(e);
  const soon = countdown(e.when, today);
  const host = platformOf(e.site);
  const gone = passed(e, today);
  const dated = e.when.precision === "day" && !gone;
  return (
    <>
      <div className={`nt-detail__head st-tone-${toneOfEvent(e)}`}>
        <div className="nt-detail__stub" ref={stub}>
          <DateStub when={e.when} />
          {soon && <span className="nt-soon">{soon}</span>}
          <GoingStamp url={e.url} />
        </div>
        <div className="nt-detail__main">
          <div className="nt-detail__host">
            <Logo site={e.site} name={host ?? bare(e.site)} />
            <p>
              <b>{host ?? bare(e.site)}</b>
              {host && <span>{bare(e.site)}</span>}
            </p>
          </div>
          <Dialog.Title className="nt-detail__title">{e.title}</Dialog.Title>
          <Dialog.Description className="nt-detail__when">
            {longDate(e.when)}
            {e.when.time && (
              <>
                {" · "}
                <span className="whitespace-nowrap">{e.when.time}</span>
              </>
            )}
          </Dialog.Description>
          <div className="nt-detail__pills">
            <span className={`st-pill st-tone-${kind.tone}`}>{kind.label}</span>
            <span className={`st-pill st-tone-${toneOfEvent(e)}`}>
              {e.online ? (
                "Online"
              ) : (
                <>
                  <MapPin className="h-3 w-3" aria-hidden /> {city}
                </>
              )}
            </span>
          </div>
        </div>
      </div>
      <div className="nt-detail__tear" aria-hidden />
      <div className="nt-detail__more">
        {tracked && (
          <p className="nt-detail__tracked">
            <BriefcaseBusiness className="h-4 w-4" aria-hidden />
            <span>
              {trackedLine(tracked)}, and this listing names them.
            </span>
          </p>
        )}
        {e.why && (
          <section>
            <h3 className="nt-detail__h">Why it's for you</h3>
            <p className="nt-detail__why">{e.why}</p>
          </section>
        )}
        {e.about && (
          <section>
            <h3 className="nt-detail__h">From the listing</h3>
            <blockquote className="nt-detail__about">{e.about}</blockquote>
          </section>
        )}
        {gone ? plan && <FollowUp plan={plan} field={field} /> : <EventPrep event={e} city={city} field={field} level={level} />}
        {!gone && (
          <p className="nt-detail__note">
            {e.when.time ? "The date and time are" : "The date is"} read from the listing. Check the event page before you go.
          </p>
        )}
      </div>
      <div className="nt-detail__acts">
        <a className="cc-action cc-action--sm" href={e.url} target="_blank" rel="noreferrer">
          {gone ? "Event page" : "Details and tickets"} <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
        {!gone && <GoingButton event={e} city={city} stub={() => stub.current} />}
        {dated && <CalendarButton event={e} />}
        {dated && (
          <a className="nt-act" href={googleCalendarUrl(e)} target="_blank" rel="noreferrer">
            Google Calendar <ArrowUpRight className="nt-act__icon" aria-hidden />
          </a>
        )}
        <CopyLink url={e.url} />
        {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
          <button type="button" className="nt-act" onClick={() => void navigator.share({ title: e.title, url: e.url }).catch(() => undefined)}>
            <Share2 className="nt-act__icon" aria-hidden /> Share
          </button>
        )}
      </div>
    </>
  );
}

function CopyLink({ url }: { url: string }) {
  const [done, flash] = useDone(2000);
  return (
    <button
      type="button"
      className={`nt-act${done ? " is-done" : ""}`}
      onClick={() => void navigator.clipboard?.writeText(url).then(flash, () => undefined)}
    >
      {done ? <Check className="nt-act__icon nt-pop" aria-hidden /> : <Link2 className="nt-act__icon" aria-hidden />}
      <span aria-live="polite">{done ? "Copied" : "Copy link"}</span>
    </button>
  );
}
