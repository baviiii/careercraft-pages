/**
 * "I'm going": puts the event in Your plan (plans.ts), and a copy of its stub
 * tears off and flies there, with paper bits off the button (flight.ts,
 * StubFlights). Pressed again, it comes out. A ticket in the plan wears a
 * GOING stamp, pressed on the moment it's added.
 */
import { useRef } from "react";
import { TicketCheck, TicketPlus } from "lucide-react";
import { toast } from "sonner";

import type { NetEvent } from "@/lib/careerCoach";

import { ONLINE } from "./cities";
import { toneOfEvent } from "./events";
import { flyStub } from "./flight";
import { usePlanActions, usePlans, type EventPlan } from "./plans";

/** This event's plan, if it's in one, and whether it was added since the page opened (so its stamp lands now). */
function useGoing(url: string): { plan: EventPlan | undefined; going: boolean; fresh: boolean } {
  const plans = usePlans();
  const plan = plans.data?.find((p) => p.url === url);
  const going = Boolean(plan);
  // What the plan said when it first loaded: only a change after that is pressed on with a thump.
  const atFirst = useRef<boolean | null>(null);
  if (plans.isSuccess && atFirst.current === null) atFirst.current = going;
  return { plan, going, fresh: going && atFirst.current === false };
}

export function GoingButton({ event, city, stub }: { event: NetEvent; city: string; stub: () => HTMLElement | null }) {
  const { going } = useGoing(event.url);
  const { go, drop, signedIn } = usePlanActions();
  if (!signedIn) return null;

  const toggle = async (button: HTMLButtonElement) => {
    try {
      if (going) {
        await drop(event.url);
        return;
      }
      const el = stub();
      if (el) flyStub(el, event.when, toneOfEvent(event), button);
      // On a phone, a tick you can feel as the stamp goes on (where the phone allows it).
      if (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(12);
      await go(event, event.online ? ONLINE : city);
    } catch {
      toast.error(going ? "Couldn't take that out of your plan. Try again." : "Couldn't add that to your plan. Try again.");
    }
  };

  return (
    <button type="button" className={`nt-act nt-going${going ? " is-on" : ""}`} aria-pressed={going} onClick={(ev) => void toggle(ev.currentTarget)}>
      {going ? <TicketCheck className="nt-act__icon nt-pop" aria-hidden /> : <TicketPlus className="nt-act__icon" aria-hidden />}
      <span className="nt-act__label">{going ? "Going" : "I'm going"}</span>
    </button>
  );
}

/** GOING stamped across the stub of an event in the plan, or WENT once they've said they did. */
export function GoingStamp({ url }: { url: string }) {
  const { plan, fresh } = useGoing(url);
  if (!plan || plan.status === "missed") return null;
  return (
    <span className={`nt-stamp${fresh ? " is-fresh" : ""}`} aria-hidden>
      {plan.status === "went" ? "Went" : "Going"}
    </span>
  );
}
