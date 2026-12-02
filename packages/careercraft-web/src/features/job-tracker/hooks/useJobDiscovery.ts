import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ToastAction, type ToastActionElement } from "@/components/ui/toast";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

import type { JobCatalogJob } from "../types";

/** Browse Jobs' page size: the same search, so the same best fits on top. */
const PAGE_SIZE = 50;

interface DiscoveryFilters {
  query: string;
  location: string;
}

/** Personalized defaults, seeded into the feed once the profile has loaded. */
interface DiscoveryPersonalization {
  /** The profile's own role. */
  query?: string;
  location?: string;
  /**
   * Other names for the profile's role, from onboarding. The board matches
   * on keywords, so one title finds one wording — "ICU Nurse" misses "Critical
   * Care Registered Nurse". Searched together and merged.
   */
  terms?: string[];
  /** The profile as a short sentence, for ranking by meaning. */
  profileText?: string;
  /** False while the profile is still loading — hold off the first fetch. */
  ready?: boolean;
}

/**
 * The discovery feed: the search Browse Jobs runs (job-search with `widen`),
 * live from the board. Matches first; when they run out, similar ads marked
 * `related`; a search that finds nothing because of a typo runs its
 * correction instead (`correctedFrom`).
 */
export function useJobDiscovery(
  onSavedToTracker?: () => Promise<void> | void,
  personalized?: DiscoveryPersonalization,
) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobCatalogJob[]>([]);
  const [filters, setFilters] = useState<DiscoveryFilters>({ query: "", location: "" });
  /** What the results on screen were searched for. */
  const [searched, setSearched] = useState<DiscoveryFilters | null>(null);
  /** What was typed, when the search ran a correction of it instead. */
  const [correctedFrom, setCorrectedFrom] = useState<string | null>(null);
  /** The board category the similar ads are from ("IT"). */
  const [related, setRelated] = useState<string | null>(null);
  /** The board has more matches than this page. */
  const [moreMatches, setMoreMatches] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [lastIngestSummary, setLastIngestSummary] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Only the latest search may land; an earlier, slower one must not replace it.
  const latest = useRef(0);

  /** The jobs found, or null when the search failed or a newer one replaced it. */
  const search = useCallback(
    async (
      override?: Partial<DiscoveryFilters>,
      opts?: { exact?: boolean },
    ): Promise<JobCatalogJob[] | null> => {
      const query = (override?.query ?? filters.query).trim();
      const location = (override?.location ?? filters.location).trim();
      // job-search searches the terms instead of the query when both are sent,
      // so the profile's phrasings go only with its own role, and only while
      // they still name it (changing the role keeps the old ones). As on Browse Jobs.
      const role = personalized?.query?.trim().toLowerCase() ?? "";
      const own = (personalized?.terms ?? []).filter(Boolean).slice(0, 5);
      const terms =
        role && query.toLowerCase() === role && own.some((t) => t.toLowerCase() === role)
          ? own
          : undefined;

      const run = ++latest.current;
      setIsLoading(true);
      setLastIngestSummary("");
      try {
        const { data, error } = await supabase.functions.invoke("job-search", {
          body: {
            action: "search",
            query: query || undefined,
            location: location || undefined,
            terms,
            limit: PAGE_SIZE,
            widen: true,
            exact: opts?.exact || undefined,
            profileText: personalized?.profileText,
          },
        });
        if (run !== latest.current) return null;
        if (error) throw error;

        const results = (data?.jobs || []) as JobCatalogJob[];
        const shown =
          typeof data?.correctedFrom === "string" && typeof data?.query === "string" ? data.query : query;
        setJobs(results);
        setSearched({ query: shown, location });
        setCorrectedFrom(shown !== query ? query : null);
        // Only if the box still holds what was searched: not over new typing.
        if (shown !== query) setFilters((f) => (f.query.trim() === query ? { ...f, query: shown } : f));
        setRelated(typeof data?.related?.name === "string" ? data.related.name : null);
        setMoreMatches(typeof data?.next?.page === "number");
        return results;
      } catch (e) {
        if (run !== latest.current) return null;
        toast({
          title: "Search unavailable",
          description: e instanceof Error ? e.message : "Could not reach the job board.",
          variant: "destructive",
        });
        return null;
      } finally {
        if (run === latest.current) setIsLoading(false);
      }
    },
    [filters.location, filters.query, personalized?.query, personalized?.profileText, personalized?.terms, toast],
  );

  /** The explicit refresh button — the same search, but it announces itself. */
  const refresh = useCallback(async () => {
    setIsIngesting(true);
    try {
      const results = await search();
      if (!results) return;
      const n = results.filter((j) => !j.related).length;
      const summary = `${n} job${n === 1 ? "" : "s"} found`;
      setLastIngestSummary(summary);
      toast({ title: "Refreshed", description: summary });
    } finally {
      setIsIngesting(false);
    }
  }, [search, toast]);

  const saveToTracker = useCallback(
    async (job: JobCatalogJob) => {
      setSavingId(job.id);
      try {
        const { data, error } = await supabase.functions.invoke<{ applicationId?: string }>(
          "job-search",
          {
            body: { action: "save_to_tracker", job },
          },
        );
        if (error) throw error;
        const action = data?.applicationId
          ? (createElement(
              ToastAction,
              {
                altText: "Run ATS check",
                onClick: () => navigate(`/analysis?application=${data.applicationId}`),
              },
              "ATS check",
            ) as unknown as ToastActionElement)
          : undefined;
        toast({
          title: "Saved to your board",
          description: "It's in the Saved lane.",
          action,
        });
        await onSavedToTracker?.();
      } catch (e) {
        toast({
          title: "Save failed",
          description: e instanceof Error ? e.message : "Could not save job to tracker.",
          variant: "destructive",
        });
      } finally {
        setSavingId(null);
      }
    },
    [navigate, onSavedToTracker, toast],
  );

  // One-time init: wait for the profile, then search the market for the user's
  // role near them. A personalized feed stays personalized — if there is
  // genuinely nothing, an honest empty state beats generic filler.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    if (personalized?.ready === false) return;
    didInit.current = true;

    const q = personalized?.query?.trim() || "";
    const loc = personalized?.location?.trim() || "";

    if (!q && !loc) {
      void search();
      return;
    }

    setFilters({ query: q, location: loc });

    void (async () => {
      const results = await search({ query: q, location: loc });

      // Adzuna resolves small suburbs poorly — it answers 200 with zero results
      // rather than erroring, so a location miss looks like a healthy empty
      // feed. Widen to the whole country before concluding there is no work.
      if (results && q && loc && !results.some((j) => !j.related)) {
        setFilters({ query: q, location: "" });
        const widened = await search({ query: q, location: "" });
        if (!widened) return;
        // Similar ads alone already say "Nothing matches … exactly".
        if (widened.some((j) => !j.related)) {
          setLastIngestSummary(`No ${q} jobs near ${loc}, so these are from across Australia`);
        } else if (widened.length === 0) {
          setLastIngestSummary(`No ${q} jobs listed right now`);
        }
      }
    })();
  }, [personalized?.ready, personalized?.query, personalized?.location, search]);

  return {
    jobs,
    filters,
    setFilters,
    searched,
    correctedFrom,
    related,
    moreMatches,
    isLoading,
    isIngesting,
    lastIngestSummary,
    savingId,
    search,
    refresh,
    saveToTracker,
  };
}

export type JobDiscovery = ReturnType<typeof useJobDiscovery>;
