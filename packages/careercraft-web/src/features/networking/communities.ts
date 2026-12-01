/**
 * Networking → Groups to join: what the page adds to the coach's picks. Each
 * platform's own search for the job, always there (with nothing picked, or
 * the coach out of reach, the section still has somewhere to go), with the
 * city's own subreddit where it has one, and the words for each platform and
 * for who a group is for.
 */
import type { NetCommunity } from "@/lib/careerCoach";

import { ONLINE } from "./cities";
import type { Tone } from "./hosts";

export const PLATFORM: Record<NetCommunity["platform"], { kind: string; open: string; site: string; tone: Tone }> = {
  facebook: { kind: "Facebook group", open: "Open on Facebook", site: "www.facebook.com", tone: "cobalt" },
  reddit: { kind: "Subreddit", open: "Open on Reddit", site: "www.reddit.com", tone: "clay" },
  linkedin: { kind: "LinkedIn group", open: "Open on LinkedIn", site: "www.linkedin.com", tone: "slate" },
};

/** Who a group is for, as the card says it; nothing when its own text doesn't say. */
export function reachLine(g: NetCommunity, city: string): string | null {
  if (g.reach === "city") return city === ONLINE ? null : `For ${city}`;
  if (g.reach === "state") return "For your state";
  return g.reach === "australia" ? "Australia-wide" : null;
}

/** The capital cities' own subreddits. */
const CITY_SUBS: Record<string, string> = {
  Sydney: "sydney",
  Melbourne: "melbourne",
  Brisbane: "brisbane",
  Perth: "perth",
  Adelaide: "Adelaide",
  Canberra: "canberra",
  Hobart: "hobart",
  Darwin: "darwin",
};

export interface SiteSearch {
  name: string;
  /** For its icon; "" for its initials, where the icon service has none. */
  site: string;
  url: string;
  note: string;
}

/**
 * Each platform's own search for the job, always current because the
 * platform runs it. Facebook's and LinkedIn's ask the learner to sign in;
 * nothing is sent anywhere until they click.
 */
export function groupSearches(field: string, city: string): SiteSearch[] {
  const q = encodeURIComponent;
  const online = city === ONLINE;
  const where = online ? "Australia" : city;
  const near = online ? "in Australia" : `near ${city}`;
  const sub = CITY_SUBS[city];
  return [
    {
      name: "Facebook",
      site: "www.facebook.com",
      url: `https://www.facebook.com/search/groups/?q=${q(`${field} ${where}`)}`,
      note: `Groups ${near}`,
    },
    sub
      ? {
          name: `r/${sub}`,
          site: "www.reddit.com",
          url: `https://www.reddit.com/r/${sub}/search/?q=${q(field)}&restrict_sr=1`,
          note: `Threads on ${field}`,
        }
      : {
          name: "Reddit",
          site: "www.reddit.com",
          url: `https://www.reddit.com/search/?q=${q(`${field} ${where}`)}`,
          note: `Threads on ${field}`,
        },
    {
      name: "LinkedIn",
      site: "www.linkedin.com",
      url: `https://www.linkedin.com/search/results/groups/?keywords=${q(field)}`,
      note: `Groups for ${field}`,
    },
    {
      name: "Threads",
      site: "",
      url: `https://www.threads.com/search?q=${q(`${field} ${where}`)}`,
      note: `Posts ${near}`,
    },
  ];
}
