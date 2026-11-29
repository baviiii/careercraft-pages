/**
 * Learning (/learning): study and direction for the job in the "Going for"
 * card. Study (drills, plans, videos and guides), Resources (a kit for the
 * job: material for Guidance's gaps, references, guides, interviews, people),
 * Certifications, Guidance (a strategist's read and a roadmap) and Profile
 * (what the coach knows). Practice lives next door, in Interview Prep; the two share the
 * role and the shell (components/grow).
 *
 * These tabs used to sit inside Interview Prep, whose old links redirect
 * here.
 */
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Award, BookOpen, Compass, Library, UserCircle } from "lucide-react";

import CraftAppLayout from "@/components/craft/CraftAppLayout";
import ActiveRoleProvider from "@/components/career-dev/ActiveRoleProvider";
import CareerGuidancePanel from "@/components/career-dev/CareerGuidancePanel";
import CareerProfilePanel from "@/components/career-dev/CareerProfilePanel";
import CertificationsPanel from "@/components/career-dev/CertificationsPanel";
import ResourcesPanel from "@/components/career-dev/ResourcesPanel";
import StudyPanel from "@/components/career-dev/StudyPanel";
import TargetRoleChip from "@/components/career-dev/TargetRoleChip";
import { GrowAccent, GrowHero, GrowRise, GrowTabs } from "@/components/grow/GrowShell";
import { useActiveRole } from "@/hooks/useActiveRole";

import { learningTab, type LearningTab } from "./tabs";

export default function LearningPage() {
  return (
    <ActiveRoleProvider>
      <Learning />
    </ActiveRoleProvider>
  );
}

function Learning() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const tab = learningTab(searchParams.get("tab")) ?? "study";
  // ?drill= starts a drill in Study: a skill, or "due" for whatever's due.
  const drillRequest = tab === "study" ? searchParams.get("drill") : null;
  // Interview Prep's "see all drills" opens the drill log, once: taken out
  // of the history entry, so a refresh or Back doesn't open it again.
  const cameForLog = Boolean((location.state as { showLog?: boolean } | null)?.showLog);
  const [logAsked, setLogAsked] = useState(cameForLog);
  useEffect(() => {
    if (!cameForLog) return;
    const rest: Record<string, unknown> = { ...(location.state as Record<string, unknown>) };
    delete rest.showLog;
    navigate(location.pathname + location.search, { replace: true, state: Object.keys(rest).length ? rest : null });
  }, [cameForLog, location.state, location.pathname, location.search, navigate]);
  // Panels wait for the role (GrowTabs' ready), so they mount once, for it.
  const { role, level, loading } = useActiveRole();
  const field = role ?? undefined;
  const seniority = level ?? undefined;
  // Every tab's results belong to one job (and level): keyed on it, a panel
  // starts over when the job changes, so nothing for the old job lands late.
  const roleKey = `${field ?? ""}|${seniority ?? ""}`;

  // An old name in the address becomes the tab's own.
  useEffect(() => {
    const raw = searchParams.get("tab");
    if (raw && raw !== tab) {
      const next = new URLSearchParams(searchParams);
      if (tab === "study") next.delete("tab");
      else next.set("tab", tab);
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, tab, setSearchParams]);

  const setTab = (next: LearningTab) => setSearchParams(next === "study" ? {} : { tab: next });
  /** A plan's "set up a mock" step: Interview Prep, scrolled to its setup. */
  const setUpMock = () => navigate("/interview-prep", { state: { setup: true } });

  return (
    <CraftAppLayout topBarLeft={<div className="cc-label-sm text-[color:var(--cc-ash)]">Learning</div>}>
      <GrowHero
        tone="sage"
        eyebrow="Between rounds"
        title={
          <>
            Close the <GrowAccent>gaps.</GrowAccent>
          </>
        }
      />

      <GrowRise>
        <div className="mt-8">
          <TargetRoleChip />
        </div>
      </GrowRise>

      <GrowRise delay={0.14}>
        <GrowTabs
          name="learning"
          tone="sage"
          value={tab}
          onChange={setTab}
          ready={!loading}
          tabs={[
            {
              id: "study",
              label: "Study",
              icon: BookOpen,
              content: (
                <StudyPanel
                  key={roleKey}
                  field={field}
                  drillRequest={drillRequest}
                  onDrillRequestHandled={() => setSearchParams({}, { replace: true })}
                  onSetUpMock={setUpMock}
                  showLog={logAsked}
                  onShowLogHandled={() => setLogAsked(false)}
                />
              ),
            },
            {
              id: "resources",
              label: "Resources",
              icon: Library,
              content: (
                <ResourcesPanel
                  key={roleKey}
                  field={field}
                  level={seniority}
                  onNavigate={(next) => setTab(learningTab(next) ?? "study")}
                  onDrill={(skill) => setSearchParams({ drill: skill })}
                />
              ),
            },
            {
              id: "certifications",
              label: "Certifications",
              icon: Award,
              content: <CertificationsPanel key={roleKey} field={field} level={seniority} />,
            },
            { id: "guidance", label: "Guidance", icon: Compass, content: <CareerGuidancePanel key={roleKey} field={field} /> },
            {
              id: "profile",
              label: "Profile",
              icon: UserCircle,
              content: <CareerProfilePanel onNavigate={(next) => setTab(learningTab(next) ?? "study")} />,
            },
          ]}
        />
      </GrowRise>
    </CraftAppLayout>
  );
}
