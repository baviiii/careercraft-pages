/**
 * A group to join online: its initials with the platform's icon in the
 * corner, its name, what its own page says about its size and who it's for,
 * why the coach picked it, and on a subreddit the threads the search found
 * there. With the pointer resting on it, what the group's own page says.
 */
import { useState } from "react";
import * as HoverCard from "@radix-ui/react-hover-card";
import { ArrowUpRight } from "lucide-react";

import { initials } from "@/lib/brandLogos";
import type { NetCommunity } from "@/lib/careerCoach";

import { PLATFORM, reachLine } from "./communities";
import { spotlight } from "./events";
import { bare, toneOf } from "./hosts";
import { Logo } from "./marks";

export default function CommunityCard({ group: g, city }: { group: NetCommunity; city: string }) {
  const [peek, setPeek] = useState(false);
  const p = PLATFORM[g.platform];
  const facts = [g.access && (g.access === "private" ? "Private" : "Public"), g.members, reachLine(g, city)].filter(Boolean);

  const card = (
    <article
      className={`nt-group nt-join st-tone-${p.tone}`}
      onPointerMove={spotlight}
      onFocus={(ev) => ev.preventDefault()}
      onBlur={(ev) => ev.preventDefault()}
    >
      <div className="nt-group__top">
        <span className={`nt-mark st-tone-${toneOf(g.name)}`} aria-hidden>
          <span className="nt-mark__letters">{initials(g.name.replace(/^r\//, ""))}</span>
          <span className="nt-mark__badge">
            <Logo site={p.site} name={p.kind} size="sm" />
          </span>
        </span>
        <span className={`st-pill st-tone-${p.tone}`}>{p.kind}</span>
      </div>
      <div className="nt-group__names">
        <a className="nt-group__name" href={g.url} target="_blank" rel="noreferrer">
          {g.name}
          <ArrowUpRight className="nt-group__arrow" aria-hidden />
        </a>
        {facts.length > 0 && <p className="nt-group__rest">{facts.join(" · ")}</p>}
      </div>
      {g.why && <p className="nt-group__why">{g.why}</p>}
      {g.threads && g.threads.length > 0 && (
        <div className="nt-join__asked">
          <p className="nt-join__label">Asked there</p>
          <ul>
            {g.threads.map((t, i) => (
              <li key={i}>
                <a href={t.url} target="_blank" rel="noreferrer">
                  “{t.title}”
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="nt-group__foot">
        <span className="nt-group__site">
          <Logo site={p.site} name={p.kind} size="sm" />
          {bare(p.site)}
        </span>
        <a className="nt-act" href={g.url} target="_blank" rel="noreferrer">
          {p.open} <ArrowUpRight className="nt-act__icon" aria-hidden />
        </a>
      </div>
    </article>
  );

  if (!g.about) return card;
  return (
    <HoverCard.Root open={peek} onOpenChange={setPeek} openDelay={450} closeDelay={80}>
      <HoverCard.Trigger asChild>{card}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content side="top" align="center" sideOffset={10} collisionPadding={16} className="cc-study cc-net nt-peek">
          <div className={`nt-peek__card st-tone-${p.tone}`}>
            <p className="nt-peek__label">
              <Logo site={p.site} name={p.kind} size="sm" />
              From the group's page on {bare(p.site)}
            </p>
            <p className="nt-peek__text">{g.about}</p>
          </div>
          <HoverCard.Arrow className="nt-peek__arrow" width={18} height={9} />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
