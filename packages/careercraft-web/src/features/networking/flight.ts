/**
 * Saying "Going" tears a copy of the ticket's stub off and sends it up to
 * Your plan, with a burst of paper bits off the button. The button only knows
 * where the stub is; the plan strip knows where it lands. These are the
 * messages between them: window events, so the ticket doesn't need the strip
 * (or the strip to be on screen at all). When a stub is on its way to the
 * strip's pocket, the strip hears "bound", and "landed" when it arrives, so
 * the pocket can catch it and its count can turn over then.
 */
import { useEffect } from "react";

import type { NetEvent } from "@/lib/careerCoach";

import type { Tone } from "./hosts";

export interface Flight {
  id: number;
  /** Where the stub is on screen when it tears off. */
  from: { left: number; top: number; width: number; height: number };
  when: NetEvent["when"];
  tone: Tone;
  /** The middle of the button that was pressed: the paper bits burst from there. */
  spark: { x: number; y: number } | null;
}

const EVENT = "faircopy:stub-flight";
const ARRIVAL = "faircopy:stub-arrival";
let next = 1;

export function flyStub(stub: HTMLElement, when: NetEvent["when"], tone: Tone, button?: HTMLElement | null): void {
  const r = stub.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const b = button?.getBoundingClientRect();
  const detail: Flight = {
    id: next++,
    from: { left: r.left, top: r.top, width: r.width, height: r.height },
    when,
    tone,
    spark: b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null,
  };
  window.dispatchEvent(new CustomEvent<Flight>(EVENT, { detail }));
}

export function useFlights(onFlight: (f: Flight) => void): void {
  useEffect(() => {
    const listener = (e: Event) => onFlight((e as CustomEvent<Flight>).detail);
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
  }, [onFlight]);
}

export type Arrival = "bound" | "landed";

/** A stub has set off for the plan's pocket, or got there. */
export function arrive(phase: Arrival): void {
  window.dispatchEvent(new CustomEvent<Arrival>(ARRIVAL, { detail: phase }));
}

export function useArrivals(onArrival: (phase: Arrival) => void): void {
  useEffect(() => {
    const listener = (e: Event) => onArrival((e as CustomEvent<Arrival>).detail);
    window.addEventListener(ARRIVAL, listener);
    return () => window.removeEventListener(ARRIVAL, listener);
  }, [onArrival]);
}

/** Where a stub lands: the plan strip marks its slot with this attribute. */
export const LANDING = "data-plan-landing";
