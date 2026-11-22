/**
 * Interview Prep hub: practice only. Practice (your interviews, setup and
 * progress) · History · Stories. Study, resources, certifications, guidance
 * and the career profile live next door in Learning (/learning), which old
 * links to those tabs here are sent on to.
 * Live session: /interview-prep/room
 */
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookMarked, History, Home } from "lucide-react";
import CraftAppLayout from "@/components/craft/CraftAppLayout";
import { GrowAccent, GrowHero, GrowRise, GrowTabs } from "@/components/grow/GrowShell";
import { useActiveRole } from "@/hooks/useActiveRole";
import { settleScroll } from "@/lib/settleScroll";
import ActiveRoleProvider from "@/components/career-dev/ActiveRoleProvider";
import TargetRoleChip from "@/components/career-dev/TargetRoleChip";
import InterviewHome from "@/components/interview/InterviewDashboard";
import { learningTab } from "@/features/learning/tabs";
import { HistoryPanel } from "./components/HistoryPanel";
import { SetupPanel } from "./components/SetupPanel";
import { StoriesPanel } from "./components/StoriesPanel";
import { UpcomingInterviews } from "./components/UpcomingInterviews";
import { DEFAULT_ROUND, parseRoundType, type RoundType } from "./lib/roundTypes";
import type { SetupChoice } from "./types";

type HubTab = "home" | "history" | "stories";

/** Old deep links still land somewhere sane. */
const LEGACY_TABS: Record<string, HubTab> = {
  overview: "home",
  dashboard: "home",
  practice: "home",
  setup: "home",
  interview: "home",
  evaluation: "history",
};

function resolveTab(param: string | null): HubTab {
  if (param === "history" || param === "stories") return param;
  return (param && Object.prototype.hasOwnProperty.call(LEGACY_TABS, param) && LEGACY_TABS[param]) || "home";
}

export default function InterviewHubPage() {
  return (
    <ActiveRoleProvider>
      <InterviewHub />
    </ActiveRoleProvider>
  );
}

function InterviewHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const tab = resolveTab(searchParams.get("tab"));
  const sessionId = searchParams.get("session");
  // One role for every tab: the profile's (from getting-started), or a just-this-once pick.
  const { role, level, loading: roleLoading } = useActiveRole();
  const field = role ?? undefined;
  const seniority = level ?? undefined;
  // Every tab's results belong to one job (and level). Keying the panels on it
  // rebuilds them when it changes, so neither old results nor a request still
  // in flight for the old job can land under the new one.
  const roleKey = `${field ?? ""}|${seniority ?? ""}`;
  // What is being set up. Held here, not in the setup panel, so the panels
  // around it can fill it in: "Practise this" on a round type, a step in an
  // upcoming interview's plan. ?type= and ?job= deep-link into it (the job
  // tracker links here with ?job= to practise for one application).
  const [choice, setChoice] = useState<SetupChoice>(() => {
    const type = searchParams.get("type");
    return {
      roundType: type ? parseRoundType(type) : DEFAULT_ROUND,
      jobId: searchParams.get("job"),
      framework: null,
      frameworkLevel: "Adept",
    };
  });
  const updateChoice = (patch: Partial<SetupChoice>) => setChoice((c) => ({ ...c, ...patch }));

  // Study, resources, certifications, guidance, the profile and drill history
  // moved to Learning: their old links go there. Other old names become ours.
  const raw = searchParams.get("tab");
  const moved = learningTab(raw) ?? (raw === "history" && searchParams.get("view") === "drills" ? "drills" : null);
  useEffect(() => {
    if (moved === "drills") {
      navigate("/learning", { replace: true, state: { showLog: true } });
      return;
    }
    if (moved) {
      const next = new URLSearchParams();
      if (moved !== "study") next.set("tab", moved);
      const drill = searchParams.get("drill");
      if (moved === "study" && drill) next.set("drill", drill);
      const query = next.toString();
      navigate(query ? `/learning?${query}` : "/learning", { replace: true, state: location.state });
      return;
    }
    if (raw && raw !== tab) {
      const next = new URLSearchParams(searchParams);
      if (tab === "home") next.delete("tab");
      else next.set("tab", tab);
      setSearchParams(next, { replace: true });
    }
  }, [moved, raw, tab, searchParams, setSearchParams, navigate, location.state]);

  const setTab = (next: HubTab) => {
    const params = new URLSearchParams();
    if (next !== "home") params.set("tab", next);
    // Drop session when leaving history
    if (next === "history" && sessionId) params.set("session", sessionId);
    setSearchParams(params);
  };

  // "Start practice" from anywhere, and Learning's "set up a mock" (which
  // arrives with state.setup): a request the setup honours once it is on
  // screen, held in view while what's above it loads. A count, so asking
  // again scrolls again, and each ask is honoured once.
  const cameForSetup = Boolean((location.state as { setup?: boolean } | null)?.setup);
  const [setupAsk, setSetupAsk] = useState(() => (cameForSetup ? 1 : 0));
  const setupHonoured = useRef(0);
  const [setupEl, setSetupEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!setupAsk || setupAsk === setupHonoured.current || !setupEl) return;
    setupHonoured.current = setupAsk;
    return settleScroll(setupEl);
  }, [setupAsk, setupEl]);
  // Not again on a refresh or Back.
  useEffect(() => {
    if (cameForSetup) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [cameForSetup, navigate, location.pathname, location.search]);

  const scrollToSetup = () => {
    if (tab !== "home") setTab("home");
    setSetupAsk((n) => n + 1);
  };

  /** Pick a round type from anywhere on the page and bring the setup into view. */
  const practiseType = (type: RoundType) => {
    updateChoice({ roundType: type });
    scrollToSetup();
  };

  /** Learning's Study, starting a drill on a skill (or whatever's due). */
  const drillIn = (skill?: string) => navigate(`/learning?drill=${encodeURIComponent(skill || "due")}`);
  const openStudy = () => navigate("/learning");
  const openDrillHistory = () => navigate("/learning", { state: { showLog: true } });

  /** A step from an upcoming interview's plan: that job, that round. */
  const prepareFor = (jobId: string, type: RoundType) => {
    updateChoice({ jobId, roundType: type });
    scrollToSetup();
  };

  // A moved tab's old link is on its way to Learning.
  if (moved) {
    return (
      <CraftAppLayout topBarLeft={<div className="cc-label-sm text-[color:var(--cc-ash)]">Learning</div>}>
        <div className="gr-wait mt-2" aria-busy="true" aria-label="Opening Learning" />
      </CraftAppLayout>
    );
  }

  return (
    <CraftAppLayout topBarLeft={<div className="cc-label-sm text-[color:var(--cc-ash)]">Interview prep</div>}>
      <GrowHero
        tone="cobalt"
        eyebrow="Judgment-free reps"
        title={
          <>
            Practice like it <GrowAccent>counts.</GrowAccent>
          </>
        }
      >
        <p className="mt-4 max-w-lg cc-font-editorial text-lg leading-snug text-[color:var(--cc-ink-soft)]">
          Answer, then see exactly what to fix.
        </p>
        <button type="button" onClick={scrollToSetup} className="cc-action mt-7">
          Start practice
          <ArrowUpRight className="h-4 w-4" />
        </button>
      </GrowHero>

      <GrowRise>
        <div className="mt-8">
          <TargetRoleChip />
        </div>
      </GrowRise>

      <GrowRise delay={0.14}>
        <GrowTabs
          name="practice"
          tone="cobalt"
          value={tab}
          onChange={setTab}
          ready={!roleLoading}
          tabs={[
            {
              id: "home",
              label: "Practice",
              icon: Home,
              content: (
                <div className="space-y-8">
                  <UpcomingInterviews onPrepare={prepareFor} />
                  <div id="interview-setup" ref={setSetupEl} className="scroll-mt-20">
                    <SetupPanel
                      key={roleKey}
                      role={field}
                      level={seniority}
                      choice={choice}
                      onChange={updateChoice}
                    />
                  </div>
                  <InterviewHome
                    field={field}
                    seniority={seniority}
                    onOpenHistory={(id) => {
                      const params = new URLSearchParams({ tab: "history" });
                      if (id) params.set("session", id);
                      setSearchParams(params);
                    }}
                    onStartPractice={scrollToSetup}
                    onPracticeType={practiseType}
                    onDrill={drillIn}
                    onOpenStudy={openStudy}
                    onOpenDrillHistory={openDrillHistory}
                  />
                </div>
              ),
            },
            {
              id: "history",
              label: "History",
              icon: History,
              content: <HistoryPanel highlightId={sessionId} onStartPractice={scrollToSetup} onPracticeType={practiseType} />,
            },
            {
              id: "stories",
              label: "Stories",
              icon: BookMarked,
              content: (
                <StoriesPanel key={roleKey} field={field} seniority={seniority} initialFramework={choice.framework} />
              ),
            },
          ]}
        />
      </GrowRise>
    </CraftAppLayout>
  );
}
