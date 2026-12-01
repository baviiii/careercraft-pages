/**
 * The LinkedIn profile the coach wrote, part by part in the order LinkedIn
 * shows them: a card like the top of a profile (with the headline picked),
 * then each part with its count against LinkedIn's limit and a copy button.
 * Beside it (OnLinkedIn): what to fix on the profile as it is now, and what
 * only the learner can set.
 */
import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

import { initials } from "@/lib/brandLogos";
import type { LinkedInDraft } from "@/lib/careerCoach";

import { LIMITS, roleLine, TOP_SKILLS } from "./draft";

/** What LinkedIn won't let an app do: the learner sets these on the profile. */
const ONLY_YOU = [
  {
    title: "Photo",
    text: "A clear, recent one of your face. A profile without one is easy to skip.",
  },
  {
    title: "Public URL",
    text: "Under Public profile & URL, make it linkedin.com/in/your-name, then put it on your résumé.",
  },
  {
    title: "Location",
    text: "Your city, so recruiters searching near you find you.",
  },
  {
    title: "Open to work",
    text: "Add the titles above. Choose Recruiters only if you'd rather your current employer didn't see it.",
  },
  {
    title: "Contact info",
    text: "The email you check, and your phone if you're happy to be called.",
  },
  {
    title: "Recommendations",
    text: "Ask two people you've worked with, say a manager and a colleague, to write one each.",
  },
];

export default function ProfileDraft({
  draft,
  name,
}: {
  draft: LinkedInDraft;
  name: string;
}) {
  const [pick, setPick] = useState(0);
  const headline = draft.headlines[pick] ?? draft.headlines[0] ?? "";
  const [hook, ...rest] = draft.about.split(/\n{2,}/);
  let n = 0;
  const next = () => String(++n).padStart(2, "0");

  return (
    <div className="li-sheet">
      <div className="li-card">
        <div className="li-card__banner" aria-hidden />
        <div className="li-card__body">
          <span className="li-card__face" aria-hidden>
            {initials(name || "You")}
          </span>
          <p className="li-card__name">{name || "Your name"}</p>
          {headline && <p className="li-card__headline">{headline}</p>}
          {draft.openTo.length > 0 && (
            <p className="li-card__open">
              <span aria-hidden className="li-card__dot" />
              Open to work: {draft.openTo.slice(0, 2).join(", ")}
              {draft.openTo.length > 2 ? "…" : ""}
            </p>
          )}
        </div>
      </div>

      {draft.headlines.length > 0 && (
        <Part
          n={next()}
          title="Headline"
          note="Under your name, and beside it wherever you comment or apply. Pick one; the card above shows it."
        >
          <div role="radiogroup" aria-label="Headlines" className="li-heads">
            {draft.headlines.map((h, i) => (
              <div
                key={i}
                className={`li-head${pick === i ? " is-picked" : ""}`}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={pick === i}
                  className="li-head__text"
                  onClick={() => setPick(i)}
                >
                  <span className="li-head__radio" aria-hidden />
                  {h}
                </button>
                <div className="li-tools">
                  <Count n={h.length} max={LIMITS.headline} />
                  <CopyButton text={h} label="Copy" />
                </div>
              </div>
            ))}
          </div>
        </Part>
      )}

      {draft.about && (
        <Part
          n={next()}
          title="About"
          tools={
            <>
              <Count n={draft.about.length} max={LIMITS.about} />
              <CopyButton text={draft.about} label="Copy" />
            </>
          }
        >
          <div className="li-about">
            <p>{hook}</p>
            {rest.length > 0 && (
              <>
                <p className="li-fold">
                  <span>About where “see more” cuts in</span>
                </p>
                {rest.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </>
            )}
          </div>
        </Part>
      )}

      {draft.roles.length > 0 && (
        <Part
          n={next()}
          title="Experience"
          note="Paste each into that job's Description on LinkedIn, and add its skills there too."
        >
          <div className="li-roles">
            {draft.roles.map((r, i) => (
              <article key={i} className="li-role">
                <p className="li-role__title">{r.title}</p>
                {r.company && <p className="li-role__at">{r.company}</p>}
                <p className="li-role__text">{r.text}</p>
                {r.skills.length > 0 && (
                  <ul
                    className="li-chips"
                    aria-label={`Skills for ${roleLine(r)}`}
                  >
                    {r.skills.map((s, j) => (
                      <li key={j}>{s}</li>
                    ))}
                  </ul>
                )}
                <div className="li-tools">
                  <Count n={r.text.length} max={LIMITS.roleText} />
                  <CopyButton text={r.text} label="Copy" />
                </div>
              </article>
            ))}
          </div>
        </Part>
      )}

      {draft.skills.length > 0 && (
        <Part
          n={next()}
          title="Skills"
          tools={<CopyButton text={draft.skills.join(", ")} label="Copy all" />}
        >
          <ul className="li-chips li-chips--lg">
            {draft.skills.map((s, i) => (
              <li key={i} className={i < TOP_SKILLS ? "is-top" : undefined}>
                {s}
              </li>
            ))}
          </ul>
          <p className="li-small">
            The first {Math.min(TOP_SKILLS, draft.skills.length)}, in blue, are
            your Top skills: LinkedIn shows them in your About.
          </p>
        </Part>
      )}

      {draft.openTo.length > 0 && (
        <Part
          n={next()}
          title="Open to work"
          tools={<CopyButton text={draft.openTo.join(", ")} label="Copy all" />}
        >
          <ul className="li-chips li-chips--lg">
            {draft.openTo.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
          <p className="li-small">
            On your profile, open Open to, then Finding a new job, and add these
            as job titles.
          </p>
        </Part>
      )}
    </div>
  );
}

/** What to do on LinkedIn itself: the fixes from their profile as it is, then what only they can set. */
export function OnLinkedIn({ draft }: { draft: LinkedInDraft }) {
  return (
    <div className="li-sheet">
      {draft.fixes.length > 0 && (
        <Part
          title="Fix on your LinkedIn now"
          note="From your LinkedIn as it is, most important first."
        >
          <ol className="li-fixes">
            {draft.fixes.map((f, i) => (
              <li key={i}>
                <p className="li-fixes__what">{f.what}</p>
                <p className="li-fixes__fix">{f.fix}</p>
              </li>
            ))}
          </ol>
        </Part>
      )}

      <Part
        title="Only you can do these"
        note="LinkedIn doesn't let any app change your profile, so these are yours to set."
      >
        <ul className="li-only">
          {ONLY_YOU.map((x) => (
            <li key={x.title}>
              <Check className="li-only__tick" aria-hidden />
              <span>
                <strong>{x.title}.</strong> {x.text}
              </span>
            </li>
          ))}
        </ul>
      </Part>
    </div>
  );
}

function Part({
  n,
  title,
  note,
  tools,
  children,
}: {
  n?: string;
  title: string;
  note?: string;
  tools?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="li-part" aria-label={title}>
      <header className="li-part__head">
        {n && <span className="li-part__n">{n}</span>}
        <h3 className="li-part__title">{title}</h3>
        {tools && <div className="li-tools li-tools--head">{tools}</div>}
      </header>
      {note && <p className="li-small">{note}</p>}
      {children}
    </section>
  );
}

/** "143 / 220", red once it runs over. */
function Count({ n, max }: { n: number; max: number }) {
  return (
    <span className={`li-count${n > max ? " is-over" : ""}`}>
      {n.toLocaleString("en-AU")} / {max.toLocaleString("en-AU")}
    </span>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      /* No clipboard (an old browser, or permission refused): the text is still there to select. */
    }
  };
  return (
    <button
      type="button"
      className={`li-copy${done ? " is-done" : ""}`}
      onClick={() => void copy()}
    >
      {done ? (
        <Check className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden />
      )}
      {done ? "Copied" : label}
    </button>
  );
}
