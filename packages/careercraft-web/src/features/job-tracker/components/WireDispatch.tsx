import { ArrowRight, Loader2, MapPin, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";

import { JobAdCard, type Fit } from "@/features/browse-jobs/components/JobAdCard";
import "@/features/browse-jobs/browse-jobs.css";

import type { JobDiscovery } from "../hooks/useJobDiscovery";
import type { JobApplication, JobCatalogJob } from "../types";

/** How many ads show here; Browse Jobs has the rest. */
const SHOWN = 6;

interface WireDispatchProps {
  discovery: JobDiscovery;
  /** The search's jobs, best fit first. */
  jobs: JobCatalogJob[];
  fits: Map<string, Fit>;
  /** The board row a job is already saved as. */
  findTracked: (job: JobCatalogJob) => JobApplication | undefined;
  onOpenTracked: (app: JobApplication) => void;
}

/**
 * "Find more jobs": Browse Jobs' search and cards, its best few. Matches
 * first; when they run out, similar ads under their own heading. Saving one
 * drops it in the Saved lane above. Adzuna's terms ask for a "Jobs by
 * Adzuna" credit wherever their listings appear; it sits under the results.
 * Wrapped in .cc-browse, which scopes the cards' styles.
 */
export const WireDispatch = ({ discovery, jobs, fits, findTracked, onOpenTracked }: WireDispatchProps) => {
  const { filters, setFilters, searched, correctedFrom, related, moreMatches, isLoading, isIngesting, lastIngestSummary } =
    discovery;
  const matches = jobs.filter((j) => !j.related);
  const shownMatches = matches.slice(0, SHOWN);
  const shownSimilar = jobs.filter((j) => j.related).slice(0, SHOWN - shownMatches.length);
  const where = searched?.location ? `in ${searched.location}` : "across Australia";
  const seeAll = `/au-jobs?${new URLSearchParams({ query: searched?.query ?? "", location: searched?.location ?? "" })}`;

  const card = (job: JobCatalogJob, index: number) => {
    const app = findTracked(job);
    return (
      <JobAdCard
        key={job.id}
        job={job}
        index={index}
        fit={fits.get(job.id) ?? null}
        tracked={Boolean(app)}
        saving={discovery.savingId === job.id}
        onSave={(j) => void discovery.saveToTracker(j)}
        onOpenTracker={() => app && onOpenTracked(app)}
      />
    );
  };

  return (
    <div className="cc-browse space-y-5">
      <div className="rounded-2xl border border-[color:var(--cc-hair)] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="cc-font-sans text-[15px] text-[color:var(--cc-ink-soft)]">
            {isLoading ? (
              "Searching…"
            ) : searched && (searched.query || searched.location) ? (
              <>
                {correctedFrom ? "Showing results for " : "Showing "}
                <span className="font-semibold text-[color:var(--cc-ink)]">{searched.query || "all roles"}</span>
                {searched.location ? ` in ${searched.location}` : ""}
                {correctedFrom && (
                  <>
                    .{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setFilters((f) => ({ ...f, query: correctedFrom }));
                        void discovery.search({ query: correctedFrom, location: searched.location }, { exact: true });
                      }}
                      className="underline underline-offset-2 hover:text-[color:var(--cc-ink)]"
                    >
                      Search for “{correctedFrom}” instead
                    </button>
                  </>
                )}
              </>
            ) : (
              "New jobs from across Australia."
            )}
          </p>
          {!isLoading && matches.length > 0 && (
            <span className="cc-tabular cc-font-sans text-xs text-[color:var(--cc-ash)]">
              {matches.length}
              {moreMatches ? "+" : ""} open role{matches.length === 1 && !moreMatches ? "" : "s"}
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void discovery.search();
          }}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]"
        >
          <FilterField
            icon={<Search className="h-4 w-4" />}
            label="Role"
            placeholder="Nurse, data analyst, chef…"
            value={filters.query}
            onChange={(v) => setFilters((f) => ({ ...f, query: v }))}
          />
          <FilterField
            icon={<MapPin className="h-4 w-4" />}
            label="Where"
            placeholder="Adelaide, Sydney, remote…"
            value={filters.location}
            onChange={(v) => setFilters((f) => ({ ...f, location: v }))}
          />

          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={isLoading}
              className="cc-action cc-action--sm h-[46px] flex-1 md:flex-none"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:[animation-duration:1.8s]" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Search
            </button>
            <button
              type="button"
              onClick={() => void discovery.refresh()}
              disabled={isIngesting}
              className="cc-action cc-action--ghost cc-action--sm h-[46px] flex-1 md:flex-none"
              title="Fetch the newest ads"
            >
              <RefreshCw
                className={`h-4 w-4 ${isIngesting ? "animate-spin motion-reduce:[animation-duration:1.8s]" : ""}`}
              />
              <span className="hidden sm:inline">{isIngesting ? "Refreshing…" : "Refresh"}</span>
            </button>
          </div>
        </form>

        {lastIngestSummary && (
          <p className="mt-3 cc-font-sans text-xs text-[color:var(--cc-ink-soft)]">{lastIngestSummary}</p>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="cc-jobad" style={{ animation: "none" }}>
              <div className="flex gap-3">
                <div className="cc-skel h-10 w-10 rounded-[11px]" />
                <div className="flex-1 space-y-2">
                  <div className="cc-skel h-4 w-3/4" />
                  <div className="cc-skel h-3 w-1/3" />
                </div>
              </div>
              <div className="cc-skel mt-4 h-3 w-full" />
              <div className="cc-skel mt-2 h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : shownMatches.length === 0 && shownSimilar.length === 0 ? (
        <div className="rounded-2xl border border-[color:var(--cc-hair)] bg-white px-6 py-10 text-center">
          <div className="cc-font-display text-xl tracking-tight text-[color:var(--cc-ink)]">No jobs match that</div>
          <p className="mx-auto mt-2 max-w-sm cc-font-sans text-sm text-[color:var(--cc-ink-soft)]">
            Try a broader role or another city, or refresh for the newest ads.
          </p>
        </div>
      ) : (
        <>
          {shownMatches.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{shownMatches.map(card)}</div>
          ) : (
            <p className="cc-font-sans text-[15px] text-[color:var(--cc-ink-soft)]">
              Nothing matches “{searched?.query}” exactly {where}.
            </p>
          )}
          {/* The matches ran out, so the list carries on with similar ads.
              Apart, so nobody takes them for matches. */}
          {shownSimilar.length > 0 && (
            <section className="space-y-3">
              <div>
                <h3 className="cc-font-display text-lg tracking-tight text-[color:var(--cc-ink)]">
                  {related ? `More ${related} jobs ${where}` : "Similar jobs"}
                </h3>
                {searched?.query && (
                  <p className="mt-0.5 cc-font-sans text-[13.5px] text-[color:var(--cc-ash)]">
                    Not an exact match for “{searched.query}”.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {shownSimilar.map((j, i) => card(j, shownMatches.length + i))}
              </div>
            </section>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="cc-font-sans text-xs text-[color:var(--cc-ash)]">
          Jobs by{" "}
          <a
            href="https://www.adzuna.com.au"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-[color:var(--cc-ink)]"
          >
            Adzuna
          </a>
        </p>
        {searched && !isLoading && jobs.length > 0 && (
          <Link
            to={seeAll}
            className="inline-flex items-center gap-1 cc-font-sans text-[13.5px] font-medium text-[color:var(--cc-ink)] hover:text-[color:var(--cc-rust)]"
          >
            See all in Browse Jobs
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
};

const FilterField = ({
  icon,
  label,
  placeholder,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) => (
  <label className="flex flex-col gap-1.5">
    <span className="cc-label-sm text-[color:var(--cc-ash)]">{label}</span>
    <div className="group relative flex items-center">
      <span className="pointer-events-none absolute left-3 text-[color:var(--cc-ash)] transition-colors group-focus-within:text-[color:var(--cc-rust)]">
        {icon}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-[46px] w-full rounded-xl border border-[color:var(--cc-hair-strong)] bg-white pl-9 pr-3 cc-font-sans text-sm text-[color:var(--cc-ink)] outline-none transition-all placeholder:text-[color:var(--cc-ash)] focus:border-[color:var(--cc-rust)] focus:shadow-[0_0_0_3px_var(--cc-rust-soft)]"
      />
    </div>
  </label>
);
