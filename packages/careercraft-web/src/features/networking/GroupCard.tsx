/**
 * A group or body that runs events for the job: its mark, its name, why it's
 * worth following, and (with the pointer resting on it) what its own page
 * says.
 */
import { useState } from "react";
import * as HoverCard from "@radix-ui/react-hover-card";
import { ArrowUpRight } from "lucide-react";

import type { NetGroup } from "@/lib/careerCoach";

import { spotlight } from "./events";
import { bare, nameOf, platformOf, restOf, type Tone } from "./hosts";
import { GroupMark, Logo } from "./marks";

const GROUP_KINDS: Record<string, { label: string; tone: Tone }> = {
  "professional body": { label: "Professional body", tone: "slate" },
  "meetup group": { label: "Meetup group", tone: "cobalt" },
  community: { label: "Community", tone: "clay" },
  union: { label: "Union", tone: "slate" },
  network: { label: "Network", tone: "sage" },
};

export default function GroupCard({ group: g }: { group: NetGroup }) {
  const [peek, setPeek] = useState(false);
  const kind = GROUP_KINDS[g.kind] ?? GROUP_KINDS.community!;
  const name = nameOf(g.name);
  const rest = restOf(g.name, name);
  const host = platformOf(g.site) ?? bare(g.site);

  const card = (
    <article className={`nt-group st-tone-${kind.tone}`} onPointerMove={spotlight} onFocus={(ev) => ev.preventDefault()} onBlur={(ev) => ev.preventDefault()}>
      <div className="nt-group__top">
        <GroupMark name={name} site={g.site} />
        <span className={`st-pill st-tone-${kind.tone}`}>{kind.label}</span>
      </div>
      <div className="nt-group__names">
        <a className="nt-group__name" href={g.url} target="_blank" rel="noreferrer">
          {name}
          <ArrowUpRight className="nt-group__arrow" aria-hidden />
        </a>
        {rest && <p className="nt-group__rest">{rest}</p>}
      </div>
      {g.why && <p className="nt-group__why">{g.why}</p>}
      <div className="nt-group__foot">
        <span className="nt-group__site">
          <Logo site={g.site} name={host} size="sm" />
          {host}
        </span>
        <a className="nt-act" href={g.url} target="_blank" rel="noreferrer">
          See what they run <ArrowUpRight className="nt-act__icon" aria-hidden />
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
          <div className={`nt-peek__card st-tone-${kind.tone}`}>
            <p className="nt-peek__label">
              <Logo site={g.site} name={host} size="sm" />
              From their page on {bare(g.site)}
            </p>
            <p className="nt-peek__text">{g.about}</p>
          </div>
          <HoverCard.Arrow className="nt-peek__arrow" width={18} height={9} />
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}
