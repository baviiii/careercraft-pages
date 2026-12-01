/**
 * The marks beside an event, a group or a site: the site's icon, the one the
 * rest of the app shows (lib/brandLogos: DuckDuckGo's icon service, which is
 * sent only the website's address). A group on an event site has no icon of
 * its own we can show (its page isn't fetched), so it gets its initials, with
 * the site's icon in the corner. And on an event that names a company in the
 * learner's job tracker, a pill that says so (tracked.ts).
 */
import { BriefcaseBusiness } from "lucide-react";

import { initials, useSiteLogo } from "@/lib/brandLogos";

import { platformOf, toneOf } from "./hosts";
import { trackedLine, type TrackedCompany } from "./tracked";

/** A site's icon on a small tile, or its initials when it has none. */
export function Logo({ site, name, size = "md" }: { site: string; name: string; size?: "sm" | "md" | "lg" }) {
  const logo = useSiteLogo(site);
  if (!logo) {
    return (
      <span className={`nt-logo nt-logo--${size} nt-logo--initials st-tone-${toneOf(name)}`} aria-hidden>
        {initials(name)}
      </span>
    );
  }
  return (
    <span className={`nt-logo nt-logo--${size}`} aria-hidden>
      <img src={logo.src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={logo.onError} />
    </span>
  );
}

/** A company from the job tracker that the listing names: "You applied to Canva". */
export function TrackedPill({ company }: { company: TrackedCompany }) {
  return (
    <span className="st-pill nt-tracked">
      <BriefcaseBusiness className="h-3 w-3" aria-hidden />
      {trackedLine(company)}
    </span>
  );
}

/** A group's mark: its own site's icon, or on an event site its initials with that site's icon in the corner. */
export function GroupMark({ name, site }: { name: string; site: string }) {
  const platform = platformOf(site);
  if (!platform) return <Logo site={site} name={name} size="lg" />;
  return (
    <span className={`nt-mark st-tone-${toneOf(name)}`} aria-hidden>
      <span className="nt-mark__letters">{initials(name)}</span>
      <span className="nt-mark__badge">
        <Logo site={site} name={platform} size="sm" />
      </span>
    </span>
  );
}
