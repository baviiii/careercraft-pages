/**
 * A result the coach builds and saves for one job: Learning's Resources kit,
 * Grow's Networking. The page opens on the saved one; with nothing saved it
 * builds once a visit by itself, and after that only when asked (Refresh).
 *
 * A build takes up to half a minute and costs searches and a model call, so:
 * - It outlives the page. Leaving and coming back picks the build up rather
 *   than starting another, and a build that finished meanwhile is read back
 *   from the saved copy.
 * - A job is only built for unasked once a visit: a result with nothing in it
 *   isn't saved, so otherwise every return would pay for another.
 * - A refresh that comes back with nothing keeps what's on screen.
 * - Signing out drops every build in progress, so the next person on this
 *   computer can't be handed the last one's.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { CAREER_COACH_AVAILABLE, CoachUnavailableError } from "@/lib/careerCoach";
import { savedKey, useForgetSaved, useLatestSaved, type SavedResultType } from "@/lib/savedResults";

const builds = new Map<string, Promise<unknown>>();
/** When each build in progress started, so a page coming back to one shows how far along it is. */
const startedAt = new Map<string, number>();
const autoBuilt = new Set<string>();

supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    builds.clear();
    startedAt.clear();
    autoBuilt.clear();
  }
});

/** What the coach said went wrong, without the transport's wrapping; else `fallback`. */
export function coachMessage(e: unknown, fallback: string): string {
  const raw = e instanceof Error ? e.message : "";
  const brace = raw.indexOf("{");
  if (brace >= 0) {
    try {
      const body = JSON.parse(raw.slice(brace)) as { error?: unknown };
      if (typeof body.error === "string" && body.error.trim()) return body.error;
    } catch {
      /* cut short or not JSON: fall through */
    }
  }
  if (e instanceof CoachUnavailableError && !/^Career coach error/.test(raw)) return raw;
  return fallback;
}

/** What every built result says about itself. */
export interface CoachBuilt {
  /** "none" when nothing turned up: such a result isn't saved. */
  pickedBy: string;
  reason?: string;
  builtAt: string;
}

export function useCoachBuild<T extends CoachBuilt>(opts: {
  type: SavedResultType;
  /** The job; nothing is read or built without one. */
  field?: string;
  /** Tells apart results for one job that aren't interchangeable (Networking's city). */
  scope?: string;
  /** The result in a saved row's payload, or null when there isn't one that fits `scope` (another city). */
  fromSaved: (payload: unknown, scope: string) => T | null;
  /** Runs one build. */
  run: () => Promise<T>;
  /** Tidies a fresh result before it's shown. */
  clean?: (result: T) => T;
  /** The note when a refresh finds nothing and the result on screen stays. */
  keptMessage: (next: T) => string;
  /** The note when a build fails. */
  failMessage: (e: unknown) => string;
}) {
  const { type, field, scope = "" } = opts;
  const key = `${type}|${savedKey(field) ?? ""}|${scope.trim().toLowerCase()}`;
  const forgetSaved = useForgetSaved();
  // A result with a scope is saved under it (as its level), one per scope: Melbourne's page doesn't replace Sydney's.
  const saved = useLatestSaved<unknown>(type, field, opts.scope === undefined ? undefined : scope);
  // The callbacks change every render; the build always uses the latest.
  const latest = useRef(opts);
  latest.current = opts;

  const fromSaved = useMemo(
    () => (saved.data?.payload ? latest.current.fromSaved(saved.data.payload, scope) : null),
    [saved.data, scope],
  );

  const [result, setResult] = useState<T | null>(null);
  // Built on this visit, rather than the saved one opened.
  const [fresh, setFresh] = useState(false);
  const [building, setBuilding] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const alive = useRef(true);
  const autoTried = useRef(false);
  const shown = useRef<T | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    shown.current = result;
  }, [result]);

  // The saved one, shown until a build replaces it.
  useEffect(() => {
    if (fromSaved) setResult((current) => current ?? fromSaved);
  }, [fromSaved]);

  const build = useCallback(async () => {
    if (!field) return;
    setBuilding(true);
    setFailure(null);
    try {
      let running = builds.get(key) as Promise<T> | undefined;
      if (!running) {
        startedAt.set(key, Date.now());
        running = latest.current.run().finally(() => {
          builds.delete(key);
          startedAt.delete(key);
        });
        builds.set(key, running);
      }
      const raw = await running;
      const next = latest.current.clean ? latest.current.clean(raw) : raw;
      // Even when the page was left meanwhile: coming back then opens on this one.
      void forgetSaved(type);
      if (!alive.current) return;
      if (next.pickedBy === "none" && shown.current && shown.current.pickedBy !== "none") {
        setFailure(latest.current.keptMessage(next));
        return;
      }
      setResult(next);
      setFresh(true);
    } catch (e) {
      if (alive.current) setFailure(latest.current.failMessage(e));
    } finally {
      if (alive.current) setBuilding(false);
    }
  }, [field, key, type, forgetSaved]);

  // Still finding out whether one is saved: nothing to decide yet.
  const reading = saved.isLoading || (saved.isFetching && !fromSaved);

  // Nothing saved for it yet, or a build still running from before the page
  // was left: build, or pick that build up.
  useEffect(() => {
    if (autoTried.current || !field || !CAREER_COACH_AVAILABLE) return;
    if (!builds.has(key)) {
      if (reading || fromSaved || autoBuilt.has(key)) return;
      autoBuilt.add(key);
    }
    autoTried.current = true;
    void build();
  }, [field, key, reading, fromSaved, build]);

  /** When the build in progress started (ms), or null when none is running. */
  const since = building ? (startedAt.get(key) ?? null) : null;

  return { result, fresh, building, since, failure, reading, build };
}
