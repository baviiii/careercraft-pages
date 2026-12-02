/**
 * Grow → Networking (/networking): where to meet people who do the job, near
 * the learner. Events coming up, the bodies and groups that run events for
 * the job, events online, and each event site's own live search for the job
 * in their city.
 *
 * The coach builds it and saves it (interview-coach-mcp build_networking):
 * web searches it can only pick from, each event's date and place read from
 * the search result's own text, and a line on why each pick suits this
 * learner (their level, their Guidance gaps). It opens on the first
 * Australian city in their profile, else the city it was last built for;
 * picking another city builds for that one.
 *
 * Laid out like Learning's Resources: numbered sections that fold shut, built
 * the same way (lib/useCoachBuild, kit.css). Events are tickets beside a
 * month calendar, and open whole over the page (NetworkingBoard). Above them,
 * whatever the city, Your plan: the events they've said they're going to
 * (PlanStrip), where each stub torn off a ticket lands (StubFlights).
 */
import { useState } from "react";

import CraftAppLayout from "@/components/craft/CraftAppLayout";
import ActiveRoleProvider from "@/components/career-dev/ActiveRoleProvider";
import TargetRoleChip from "@/components/career-dev/TargetRoleChip";
import { GrowAccent, GrowHero, GrowRise } from "@/components/grow/GrowShell";
import { useActiveRole } from "@/hooks/useActiveRole";
import type { Networking } from "@/lib/careerCoach";
import { useLatestSaved } from "@/lib/savedResults";

import { ONLINE, useHomeCities } from "./cities";
import CityPicker from "./CityPicker";
import NetworkingBoard from "./NetworkingBoard";
import PlanStrip from "./PlanStrip";
import StubFlights from "./StubFlights";

export default function NetworkingPage() {
  return (
    <ActiveRoleProvider>
      <NetworkingView />
    </ActiveRoleProvider>
  );
}

function NetworkingView() {
  const { role, level, loading } = useActiveRole();
  const field = role ?? undefined;
  const seniority = level ?? undefined;
  const homes = useHomeCities();
  const saved = useLatestSaved<{ networking?: Networking }>("networking", field);
  const [picked, setPicked] = useState<string | null>(null);

  const savedCity = saved.data?.payload?.networking?.city ?? null;
  const home = homes.data?.[0] ?? null;
  /* Where they live wins over the newest saved page: that can be a city they
     looked at once, and opening there every time reads as the page ignoring them. */
  const city = picked ?? home ?? savedCity;
  const settling = loading || homes.isLoading || (Boolean(field) && saved.isLoading);
  const choices = [
    ...new Set([...(homes.data ?? []), picked, home ? null : savedCity].filter((c): c is string => Boolean(c) && c !== ONLINE)),
  ];

  return (
    <CraftAppLayout topBarLeft={<div className="cc-label-sm text-[color:var(--cc-ash)]">Networking</div>}>
      <GrowHero
        tone="wheat"
        eyebrow="People in the job"
        title={
          <>
            Get in the <GrowAccent>room.</GrowAccent>
          </>
        }
      />

      <GrowRise>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <TargetRoleChip />
          {!settling && <CityPicker city={city} choices={choices} onPick={setPicked} />}
        </div>
      </GrowRise>

      <GrowRise delay={0.08}>
        <PlanStrip field={field} level={seniority} />
      </GrowRise>
      <StubFlights />

      <GrowRise delay={0.14}>
        <div className="mt-6 pb-16">
          {settling ? (
            <div className="gr-wait" aria-busy="true" aria-label="Loading" />
          ) : !field ? (
            <p className="cc-body-sm text-[color:var(--cc-ash)]">Pick the job you're going for above, and this page finds where people in it meet.</p>
          ) : !city ? (
            <p className="cc-body-sm text-[color:var(--cc-ash)]">Pick a city above, or Online, to see what's on.</p>
          ) : (
            <NetworkingBoard key={`${field}|${seniority ?? ""}|${city}`} field={field} level={seniority} city={city} />
          )}
        </div>
      </GrowRise>
    </CraftAppLayout>
  );
}
