/**
 * Your plan: the events someone has said they're going to (public.event_plans,
 * migration 20261201000000_event_plans). Each keeps the event whole, as the
 * page showed it, so it stays in the plan when the city's page is rebuilt or
 * the day passes. After the day, the page asks how it went and keeps the
 * notes written to the people met there. Read and written as the person: RLS
 * keeps everyone to their own rows, and the cache is keyed by who's signed in.
 */
import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useSessionUserId } from "@/hooks/useTargetRole";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import type { NetEvent } from "@/lib/careerCoach";

import { passed } from "./dates";
import { EVENT_KINDS } from "./events";

export type PlanStatus = "going" | "went" | "missed";

/** Someone met at the event: their name, the learner's own notes on them, the note written for them, and whether it's gone. */
export interface PlanPerson {
  name: string;
  notes?: string;
  draft?: string;
  sent?: boolean;
}

/** The event as the page showed it, with the city it was found for. */
export type PlanEvent = NetEvent & { city: string };

export interface EventPlan {
  id: string;
  url: string;
  status: PlanStatus;
  event: PlanEvent;
  people: PlanPerson[];
  /** When it last changed: saying how it went keeps it on the strip a while. */
  updatedAt: string;
}

/** People one plan keeps (the coach writes to at most five at a time, too). */
export const PEOPLE_MAX = 5;

const KEY = "event-plans";
const isWebLink = (url: unknown): url is string => typeof url === "string" && /^https?:\/\//i.test(url.trim());
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");

/**
 * A row as the page shows it, or null. The row is the person's own to edit,
 * so nothing in it is trusted to be what the page wrote: only a web link, a
 * real date and plain text get through.
 */
function readPlan(row: { id: string; url: string; status: string; event: Json; people: Json; updated_at: string }): EventPlan | null {
  const e = (row.event && typeof row.event === "object" && !Array.isArray(row.event) ? row.event : {}) as Record<string, unknown>;
  const when = (e.when && typeof e.when === "object" ? e.when : {}) as Record<string, unknown>;
  const date = str(when.date, 10);
  const title = str(e.title, 200);
  if (!isWebLink(row.url) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const people = (Array.isArray(row.people) ? row.people : []).flatMap((p): PlanPerson[] => {
    const r = (p && typeof p === "object" && !Array.isArray(p) ? p : {}) as Record<string, unknown>;
    const name = str(r.name, 80).trim();
    // A note cleared to nothing stays a note (""), so the person isn't waiting for one again.
    return name
      ? [{ name, notes: str(r.notes, 300) || undefined, draft: typeof r.draft === "string" ? r.draft.slice(0, 600) : undefined, sent: r.sent === true || undefined }]
      : [];
  });
  const kind = str(e.kind, 20);
  return {
    id: row.id,
    url: row.url,
    status: row.status === "went" || row.status === "missed" ? row.status : "going",
    event: {
      title,
      url: row.url,
      site: str(e.site, 120),
      when: {
        date,
        precision: when.precision === "month" ? "month" : "day",
        label: str(when.label, 80),
        ...(typeof when.time === "string" && when.time && { time: when.time.slice(0, 40) }),
      },
      online: e.online === true,
      kind: (Object.prototype.hasOwnProperty.call(EVENT_KINDS, kind) ? kind : "networking") as NetEvent["kind"],
      why: str(e.why, 500),
      ...(typeof e.about === "string" && e.about && { about: e.about.slice(0, 600) }),
      city: str(e.city, 60),
    },
    people: people.slice(0, PEOPLE_MAX),
    updatedAt: row.updated_at,
  };
}

const byDate = (a: EventPlan, b: EventPlan) => a.event.when.date.localeCompare(b.event.when.date);

/** Where a plan stands: still to come, waiting to hear how it went, or settled. */
export function phaseOf(plan: EventPlan, today: string): "ahead" | "ask" | "done" {
  if (plan.status !== "going") return "done";
  return passed(plan.event, today) ? "ask" : "ahead";
}

/** The plan, soonest first. Empty while signed out, or before the table exists. */
export function usePlans() {
  const userId = useSessionUserId();
  return useQuery({
    queryKey: [KEY, userId],
    enabled: Boolean(userId),
    staleTime: 30_000,
    queryFn: async (): Promise<EventPlan[]> => {
      const { data, error } = await supabase
        .from("event_plans")
        .select("id, url, status, event, people, updated_at")
        .order("event_date", { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data ?? []).flatMap((row) => {
        const plan = readPlan(row);
        return plan ? [plan] : [];
      });
    },
  });
}

/**
 * Changes to the plan. Each shows at once (the cache is changed first), and
 * the plan is read again afterwards, so a change that didn't save puts it back
 * the way it is; the caller hears about the failure.
 */
export function usePlanActions() {
  const userId = useSessionUserId();
  const queryClient = useQueryClient();

  const run = useCallback(
    async (change: (plans: EventPlan[]) => EventPlan[], write: (userId: string) => PromiseLike<{ error: unknown }>) => {
      if (!userId) throw new Error("Sign in to keep a plan.");
      // A read still on its way from the last change would land on top of this one and undo it on screen.
      await queryClient.cancelQueries({ queryKey: [KEY, userId] });
      queryClient.setQueryData<EventPlan[]>([KEY, userId], (plans) => change(plans ?? []));
      const { error } = await write(userId);
      void queryClient.invalidateQueries({ queryKey: [KEY] });
      if (error) throw error;
    },
    [queryClient, userId],
  );

  /** "Going": the event, whole, as the page showed it. */
  const go = useCallback(
    (e: NetEvent, city: string) => {
      const event: PlanEvent = { ...e, city };
      const added: EventPlan = { id: `new:${e.url}`, url: e.url, status: "going", event, people: [], updatedAt: new Date().toISOString() };
      return run(
        (plans) => [...plans.filter((p) => p.url !== e.url), added].sort(byDate),
        (user) => {
          const { url, ...rest } = event;
          return supabase
            .from("event_plans")
            .upsert(
              { user_id: user, url, status: "going", event_date: e.when.date, event: rest as unknown as Json },
              { onConflict: "user_id,url" },
            );
        },
      );
    },
    [run],
  );

  const drop = useCallback(
    (url: string) =>
      run(
        (plans) => plans.filter((p) => p.url !== url),
        (user) => supabase.from("event_plans").delete().eq("user_id", user).eq("url", url),
      ),
    [run],
  );

  const settle = useCallback(
    (url: string, status: PlanStatus) =>
      run(
        (plans) => plans.map((p) => (p.url === url ? { ...p, status, updatedAt: new Date().toISOString() } : p)),
        (user) => supabase.from("event_plans").update({ status }).eq("user_id", user).eq("url", url),
      ),
    [run],
  );

  const keepPeople = useCallback(
    (url: string, people: PlanPerson[]) => {
      const kept = people.slice(0, PEOPLE_MAX);
      return run(
        (plans) => plans.map((p) => (p.url === url ? { ...p, people: kept, updatedAt: new Date().toISOString() } : p)),
        (user) =>
          supabase
            .from("event_plans")
            .update({ people: kept as unknown as Json })
            .eq("user_id", user)
            .eq("url", url),
      );
    },
    [run],
  );

  return { go, drop, settle, keepPeople, signedIn: Boolean(userId) };
}
