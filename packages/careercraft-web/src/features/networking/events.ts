/**
 * What the event pieces share: each kind's name and colour, a ticket's
 * colour, the light that follows the mouse across a card, an event as the
 * coach is told about it, and a button's moment of "done".
 */
import { useEffect, useState, type PointerEvent } from "react";

import type { NetEvent, NetEventRef } from "@/lib/careerCoach";

import { longDate } from "./dates";
import { bare, type Tone } from "./hosts";

export const EVENT_KINDS: Record<string, { label: string; tone: Tone }> = {
  meetup: { label: "Meetup", tone: "cobalt" },
  networking: { label: "Networking", tone: "wheat" },
  workshop: { label: "Workshop", tone: "sage" },
  talk: { label: "Talk", tone: "cobalt" },
  conference: { label: "Conference", tone: "slate" },
  careers: { label: "Careers", tone: "clay" },
  social: { label: "Social", tone: "wheat" },
};
export const kindOf = (e: NetEvent) => EVENT_KINDS[e.kind] ?? EVENT_KINDS.networking!;

/** A ticket's colour: warm for one in the room, cobalt for one online. */
export const toneOfEvent = (e: NetEvent): Tone => (e.online ? "cobalt" : "wheat");

/** Keeps a card's glow under the mouse. */
export function spotlight(ev: PointerEvent<HTMLElement>) {
  if (ev.pointerType !== "mouse") return;
  const r = ev.currentTarget.getBoundingClientRect();
  ev.currentTarget.style.setProperty("--mx", `${ev.clientX - r.left}px`);
  ev.currentTarget.style.setProperty("--my", `${ev.clientY - r.top}px`);
}

/** An event as the coach is told about it (Get ready, follow-up notes): what the page shows, nothing about who's asking. */
export function refOf(e: NetEvent, city: string): NetEventRef {
  return {
    title: e.title,
    url: e.url,
    site: bare(e.site),
    kind: kindOf(e).label,
    when: `${longDate(e.when)}${e.when.time ? ` · ${e.when.time}` : ""}`,
    place: e.online ? "Online" : city,
    ...(e.why && { why: e.why.slice(0, 500) }),
    ...(e.about && { about: e.about.slice(0, 1000) }),
  };
}

/** A button that says, for a moment, that it worked. */
export function useDone(ms = 2400): [boolean, () => void] {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), ms);
    return () => clearTimeout(t);
  }, [done, ms]);
  return [done, () => setDone(true)];
}
