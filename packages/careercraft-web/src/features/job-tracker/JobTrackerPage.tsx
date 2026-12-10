import { Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { CraftAppLayout } from "@/components/craft/CraftAppLayout";
import { CraftEmpty } from "@/components/craft/AppPrimitives";
import type { Fit } from "@/features/browse-jobs/components/JobAdCard";
import { letterLabel } from "@/features/cover-letter/lib/letterLabel";
import { ExtensionCard, ExtensionHint } from "@/features/extension/ExtensionNudge";
import { usePersonalization } from "@/hooks/usePersonalization";

import { JobDetailPanel } from "./components/JobDetailPanel";
import { JobFilterBar } from "./components/JobFilterBar";
import { TrackerBoard } from "./components/TrackerBoard";
import { UpNext } from "./components/UpNext";
import { WireDispatch } from "./components/WireDispatch";
import { AddJobDialog } from "./dialogs/AddJobDialog";
import { DeleteJobDialog } from "./dialogs/DeleteJobDialog";
import { useJobAutomation } from "./hooks/useJobAutomation";
import { useJobDiscovery } from "./hooks/useJobDiscovery";
import { useJobTracker } from "./hooks/useJobTracker";
import { confettiFrom, firstCelebration } from "./lib/confetti";
import { importToForm, takePendingImport, type JobImport } from "./lib/jobImport";
import { STATUS_ORDER } from "./types";
import type { ApplicationStatus, JobApplication, JobCatalogJob } from "./types";
import "./tracker.css";

/* Browse Jobs' rule for "already saved": the link matches, or the title,
   company and place all do (SA Health posts a dozen "Registered Nurse" ads). */
const titleKey = (title: string, company: string, location: string | null | undefined) =>
  `${title}|${company}|${location ?? ""}`.trim().toLowerCase();

export default function JobTrackerPage() {
  const navigate = useNavigate();
  const {
    loading,
    applications,
    resumes,
    coverLetters,
    stats,
    filters,
    setFilters,
    getResumeName,
    getLatestAtsCheck,
    refreshApplications,
    mutations,
  } = useJobTracker();
  const perso = usePersonalization();
  // Only send a real city — never the "australia" fallback. Adzuna stores
  // state names ("New South Wales", "Victoria"), so a country-wide `ilike`
  // filter matches almost nothing and silently empties the feed.
  const personalizedCity = (
    perso.profile.preferredLocations[0] ||
    perso.profile.location ||
    ""
  )
    .split(",")[0]
    .trim();
  const discovery = useJobDiscovery(refreshApplications, {
    query: perso.hasPersonalizationData ? perso.getPersonalizedJobQuery() : undefined,
    location:
      perso.hasPersonalizationData && personalizedCity ? personalizedCity : undefined,
    // The alternate phrasings, when onboarding produced them. Falls back to the
    // single title above for anyone who onboarded before this existed.
    terms: perso.profile.searchTerms?.length ? perso.profile.searchTerms : undefined,
    profileText: perso.hasPersonalizationData
      ? perso.getProfileEmbeddingText() ?? undefined
      : undefined,
    ready: !perso.loading,
  });
  const automation = useJobAutomation();

  const [addOpen, setAddOpen] = useState(false);
  /* A job captured by the browser extension (via /save-job) opens Add Job
     pre-filled, once the tracker has loaded. */
  const [captured, setCaptured] = useState<JobImport | null>(null);
  useEffect(() => {
    if (loading) return;
    const job = takePendingImport();
    if (job) {
      setCaptured(job);
      setAddOpen(true);
    }
  }, [loading]);
  const [viewTarget, setViewTarget] = useState<JobApplication | null>(null);
  /* The job pop-up opens on the job, or straight on its edit form (the card
     menu's "Edit"). Editing never leaves the pop-up. */
  const [panelMode, setPanelMode] = useState<"view" | "edit">("view");
  const openJob = useCallback((app: JobApplication, mode: "view" | "edit" = "view") => {
    setPanelMode(mode);
    setViewTarget(app);
  }, []);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);

  const searchFilteredApplications = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (a) =>
        a.company.toLowerCase().includes(q) ||
        a.job_title.toLowerCase().includes(q),
    );
  }, [applications, filters.search]);

  const pipelineApplications = useMemo(() => {
    if (filters.status === "all") return searchFilteredApplications;
    return searchFilteredApplications.filter((a) => a.status === filters.status);
  }, [filters.status, searchFilteredApplications]);

  const lanes = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        items: pipelineApplications.filter((a) => a.status === status),
      })),
    [pipelineApplications],
  );

  // Each job's fit for the profile, scored exactly as Browse Jobs scores it.
  const { isJobRecommended } = perso;
  const discoveryFits = useMemo(() => {
    const map = new Map<string, Fit>();
    if (!perso.hasPersonalizationData) return map;
    for (const j of discovery.jobs) {
      const r = isJobRecommended({
        title: j.title,
        company: j.company,
        salaryMin: j.salary_min ?? undefined,
        salaryMax: j.salary_max ?? undefined,
        salaryIsPredicted: j.salary_is_predicted,
        location: j.location ?? undefined,
        type: j.job_type ?? undefined,
        category: j.category ?? undefined,
        description: `${j.title}. ${j.description_snippet ?? ""}`,
        isRemote: j.is_remote,
        similarity: j.similarity,
      });
      map.set(j.id, { match: r.match, band: r.band, reasons: r.reasons });
    }
    return map;
  }, [discovery.jobs, perso.hasPersonalizationData, isJobRecommended]);

  // Best fit first, then newest; the board's own order without a profile.
  const rankedDiscoveryJobs = useMemo(() => {
    if (!perso.hasPersonalizationData) return discovery.jobs;
    const posted = (j: JobCatalogJob) => (j.posted_at ? new Date(j.posted_at).getTime() : 0);
    return [...discovery.jobs].sort(
      (a, b) =>
        (discoveryFits.get(b.id)?.match ?? 0) - (discoveryFits.get(a.id)?.match ?? 0) || posted(b) - posted(a),
    );
  }, [discovery.jobs, discoveryFits, perso.hasPersonalizationData]);

  // The board row a discovered job is already saved as, if any. Saving
  // doesn't dedupe server-side, so this is what stops a second copy.
  const findTracked = useMemo(() => {
    const byUrl = new Map<string, JobApplication>();
    const byTitle = new Map<string, JobApplication>();
    for (const a of applications) {
      if (a.job_url) byUrl.set(a.job_url, a);
      byTitle.set(titleKey(a.job_title, a.company, a.location), a);
    }
    return (j: JobCatalogJob) =>
      (j.canonical_url ? byUrl.get(j.canonical_url) : undefined) ??
      byTitle.get(titleKey(j.title, j.company, j.location));
  }, [applications]);

  useEffect(() => {
    if (!viewTarget) return;
    automation.loadEvents(viewTarget.id).catch(() => undefined);
  }, [viewTarget, automation.loadEvents]);

  /* Hand an application to /analysis?application=<id>. /analysis loads the
     tracked job directly (its URL, description, résumé, and cover letter),
     never reopens an earlier job's held check, and writes the full ad back
     onto this job when the user pastes it there. */
  const analyseApplication = useCallback(
    (app: JobApplication) => {
      const qs = new URLSearchParams({ application: app.id });
      if (app.resume_id) qs.set("id", app.resume_id);
      navigate(`/analysis?${qs.toString()}`);
    },
    [navigate],
  );
  const openAtsCheck = useCallback(
    (checkId: string) => navigate(`/analysis?check=${checkId}`),
    [navigate],
  );

  /* The cover letter desk loads the application itself from the id, prefills
     its ad and résumé, and attaches the letter here when it's saved. */
  const writeCoverLetter = useCallback(
    (app: JobApplication) => navigate(`/cover-letter?application=${app.id}`),
    [navigate],
  );
  const openCoverLetter = useCallback(
    (letterId: string) => navigate(`/cover-letter?letter=${letterId}`),
    [navigate],
  );
  /* The detail panel reads the live row, so a move made from inside it (or
     anywhere else) shows straight away. */
  const viewing = useMemo(
    () => (viewTarget ? applications.find((a) => a.id === viewTarget.id) ?? viewTarget : null),
    [viewTarget, applications],
  );

  const viewLetter = useMemo(() => {
    const id = viewing?.cover_letter_id;
    const cl = id ? coverLetters.find((c) => c.id === id) : undefined;
    return cl && viewing
      ? { id: cl.id, label: letterLabel(cl, viewing), excerpt: cl.content }
      : null;
  }, [viewing, coverLetters]);

  /* Every stage change goes through here: the card's button and menu, the
     detail panel, and drag and drop. The first time a job reaches Offer it
     gets a second of confetti (skipped under reduce motion). */
  const moveTo = useCallback(
    async (id: string, status: ApplicationStatus) => {
      const from = applications.find((a) => a.id === id)?.status;
      if (!from || from === status) return;
      await mutations.updateStatus(id, status);
      if (status === "offer" && firstCelebration(id)) {
        window.setTimeout(
          () => confettiFrom(document.querySelector(`[data-card-id="${id}"]`)),
          450,
        );
      }
    },
    [applications, mutations],
  );

  /* ───── Loading state ─────────────────────────────────────── */
  if (loading) {
    return (
      <CraftAppLayout>
        <div className="grid place-items-center py-32">
          <div className="text-center">
            <div className="cc-kicker mb-3">Loading your board</div>
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[color:var(--cc-hair-strong)] border-t-[color:var(--cc-rust)] motion-reduce:[animation-duration:1.8s]" />
          </div>
        </div>
      </CraftAppLayout>
    );
  }

  const total = applications.length;
  const onTheGo = stats.saved + stats.applied + stats.interview;
  const sent = total - stats.saved;
  const heardBack = stats.interview + stats.offer + stats.rejected;
  const headline = [
    `${onTheGo} on the go`,
    stats.interview > 0 && `${stats.interview} interview${stats.interview === 1 ? "" : "s"} lined up`,
    stats.offer > 0 && `${stats.offer} offer${stats.offer === 1 ? "" : "s"}`,
    sent > 0 && `heard back from ${heardBack} of ${sent} sent`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <CraftAppLayout
      topBarLeft={
        <div className="cc-label-sm text-[color:var(--cc-ash)]">Job tracker</div>
      }
      headerActions={
        <button onClick={() => setAddOpen(true)} className="cc-action cc-action--sm">
          <Plus className="h-3.5 w-3.5" /> Add a job
        </button>
      }
    >
      <div className="cc-board space-y-10">
        <header>
          <div className="cc-kicker">Job tracker</div>
          <h1 className="mt-3 cc-font-display text-4xl leading-[0.95] tracking-tight md:text-5xl">
            Your job hunt
          </h1>
          {total > 0 && (
            <p className="mt-3 cc-font-sans text-base text-[color:var(--cc-ink-soft)] md:text-lg">
              {headline}
            </p>
          )}
        </header>

        {total === 0 ? (
          <div>
            <CraftEmpty
              kicker="Job tracker"
              title="Your board's empty."
              body="Add a job you're eyeing, save one from Find more jobs below, or use the Faircopy browser button on any job ad."
              ctaLabel="Add a job"
              onCta={() => setAddOpen(true)}
            />
            <ExtensionCard />
          </div>
        ) : (
          <>
            <UpNext
              applications={applications}
              onOpen={(app) => openJob(app)}
              onShowSaved={() => setFilters((f) => ({ ...f, status: "saved" }))}
            />

            <section aria-label="Your board" className="space-y-4">
              <JobFilterBar
                search={filters.search}
                onSearchChange={(v) => setFilters((f) => ({ ...f, search: v }))}
                status={filters.status}
                onStatusChange={(v) => setFilters((f) => ({ ...f, status: v }))}
              />

              {pipelineApplications.length === 0 ? (
                <p className="rounded-2xl border border-[color:var(--cc-hair)] bg-white px-5 py-6 cc-font-sans text-[15px] text-[color:var(--cc-ink-soft)]">
                  Nothing matches that.{" "}
                  <button
                    type="button"
                    className="cc-link text-[color:var(--cc-ink)]"
                    onClick={() => setFilters({ search: "", status: "all" })}
                  >
                    Show everything
                  </button>
                </p>
              ) : (
                <TrackerBoard
                  lanes={lanes}
                  getResumeName={getResumeName}
                  getLatestAtsCheck={getLatestAtsCheck}
                  onView={(app) => openJob(app)}
                  onEdit={(app) => openJob(app, "edit")}
                  onDelete={setDeleteTarget}
                  onMove={(id, status) => void moveTo(id, status)}
                />
              )}
            </section>
          </>
        )}

        <section aria-labelledby="find-jobs-title" className="space-y-4">
          <h2 id="find-jobs-title" className="cc-font-display text-xl tracking-tight">
            Find more jobs
          </h2>
          <ExtensionHint>Spotted one on another site? Save it from there with a click.</ExtensionHint>
          <WireDispatch
            discovery={discovery}
            jobs={rankedDiscoveryJobs}
            fits={discoveryFits}
            findTracked={findTracked}
            onOpenTracked={(app) => openJob(app)}
          />
        </section>
      </div>

      {/* Dialogs */}
      <AddJobDialog
        open={addOpen}
        onOpenChange={(o) => {
          setAddOpen(o);
          if (!o) setCaptured(null);
        }}
        resumes={resumes}
        coverLetters={coverLetters}
        onSubmit={mutations.createApplication}
        initial={captured ? importToForm(captured) : null}
        sourceLabel={captured?.source}
      />

      <JobDetailPanel
        application={viewing}
        open={!!viewing}
        onOpenChange={(o) => !o && setViewTarget(null)}
        resumeName={viewing ? getResumeName(viewing.resume_id) : null}
        hasCoverLetter={Boolean(viewing?.cover_letter_id)}
        coverLetter={viewLetter}
        atsCheck={viewing ? getLatestAtsCheck(viewing.id) : null}
        initialMode={panelMode}
        resumes={resumes}
        coverLetters={coverLetters}
        onSaveEdit={mutations.updateApplication}
        onStatusChange={(id, status) => void moveTo(id, status)}
        events={viewing ? automation.eventsByApplication[viewing.id] || [] : []}
        onAnalyse={analyseApplication}
        onOpenAtsCheck={openAtsCheck}
        onWriteCoverLetter={writeCoverLetter}
        onOpenCoverLetter={openCoverLetter}
        onLoadTimeline={(id) => automation.loadEvents(id).then(() => undefined)}
        onClassifyEmail={(id, subject, body) => automation.classifyEmail(id, subject, body)}
        onConfirmStatusUpdate={async (id, status) => {
          // The move happens server-side; pull the board so the card follows.
          await automation.confirmStatusUpdate(id, status);
          await refreshApplications();
        }}
      />

      <DeleteJobDialog
        application={deleteTarget}
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await mutations.deleteApplication(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </CraftAppLayout>
  );
}
