/**
 * Companies in the learner's job tracker, so an event whose listing names one
 * says so: "You applied to Atlassian". Names are matched the way Market News
 * matches its stories (market-news/lib/news.ts): legal endings dropped, whole
 * words only, and names too ordinary to mean one company left out.
 */
import { useQuery } from "@tanstack/react-query";

import { trackedCompanyIn, trackedCompanyNames } from "@/features/market-news/lib/news";
import type { ApplicationStatus } from "@/features/job-tracker/types";
import { useSessionUserId } from "@/hooks/useTargetRole";
import { supabase } from "@/integrations/supabase/client";
import type { NetEvent } from "@/lib/careerCoach";

export interface TrackedCompany {
  /** As a listing would write it ("KPMG", not "KPMG Australia Pty Ltd"). */
  name: string;
  /** The furthest any application there has got. */
  status: ApplicationStatus;
}

const FURTHEST: ApplicationStatus[] = ["saved", "rejected", "applied", "interview", "offer"];
const further = (a: ApplicationStatus, b: ApplicationStatus) => (FURTHEST.indexOf(a) >= FURTHEST.indexOf(b) ? a : b);

/** Each company in the tracker once, with the furthest it has got. */
export function useTrackedCompanies() {
  const userId = useSessionUserId();
  return useQuery({
    queryKey: ["networking-tracked", userId],
    enabled: Boolean(userId),
    staleTime: 60_000,
    queryFn: async (): Promise<TrackedCompany[]> => {
      const { data, error } = await supabase.from("job_applications").select("company, status");
      if (error) throw error;
      const best = new Map<string, ApplicationStatus>();
      for (const row of data ?? []) {
        const [name] = trackedCompanyNames([row.company]);
        const raw = String(row.status ?? "");
        const status = (FURTHEST as string[]).includes(raw) ? (raw as ApplicationStatus) : "saved";
        if (name) best.set(name, best.has(name) ? further(best.get(name)!, status) : status);
      }
      return [...best].map(([name, status]) => ({ name, status }));
    },
  });
}

/** The tracked company an event's title or listing names, if any. */
export function trackedIn(e: NetEvent, companies: TrackedCompany[] | undefined): TrackedCompany | null {
  if (!companies?.length) return null;
  const name = trackedCompanyIn(`${e.title}. ${e.about ?? ""}`, companies.map((c) => c.name));
  return companies.find((c) => c.name === name) ?? null;
}

/** "You applied to Canva", as a badge says it. */
export function trackedLine(c: TrackedCompany): string {
  switch (c.status) {
    case "offer":
      return `You have an offer from ${c.name}`;
    case "interview":
      return `You're interviewing at ${c.name}`;
    case "applied":
    case "rejected":
      return `You applied to ${c.name}`;
    default:
      return `${c.name} is in your tracker`;
  }
}
