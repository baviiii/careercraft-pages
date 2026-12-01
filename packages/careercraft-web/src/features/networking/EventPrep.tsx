/**
 * Get ready, on the open ticket of an event still to come: what to say when
 * someone asks what you do (in your words, from your own résumé), three
 * questions to ask the people there, and one thing to look up first. The
 * coach writes it on request (interview-coach-mcp prep_event, one model call)
 * and saves it against the event's link, so it's there next time. "Practise
 * it" lights the intro up word by word at a calm speaking pace, so it can be
 * said out loud along with it.
 */
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Loader2, MessageSquareQuote, RotateCcw, Search, Sparkles, Timer } from "lucide-react";

import { CAREER_COACH_AVAILABLE, careerCoach, type EventPrep as Prep, type NetEvent } from "@/lib/careerCoach";
import { useForgetSaved, useLatestSaved } from "@/lib/savedResults";
import { coachMessage } from "@/lib/useCoachBuild";

import { refOf, useDone } from "./events";

const sameText = (a: unknown, b: string) => typeof a === "string" && a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The saved one, if it was written for this event and this job. Saved results
 * are filed by a lower-cased, shortened key, so two links can share one; and
 * an intro for a job they've since moved on from isn't theirs any more. A
 * saved row is the learner's own to edit, too: only text gets through.
 */
function readSaved(payload: unknown, url: string, field: string | undefined): Prep | null {
  const saved = payload as { prep?: Record<string, unknown>; url?: unknown; field?: unknown } | null;
  if (saved?.url !== url || (field && !sameText(saved.field, field))) return null;
  const p = saved.prep;
  if (!p || typeof p.intro !== "string") return null;
  const questions = (Array.isArray(p.questions) ? p.questions : []).filter((q): q is string => typeof q === "string").slice(0, 3);
  return {
    intro: p.intro.slice(0, 600),
    questions: questions.map((q) => q.slice(0, 240)),
    beforeYouGo: typeof p.beforeYouGo === "string" ? p.beforeYouGo.slice(0, 320) : "",
    missing: typeof p.missing === "string" && p.missing ? p.missing.slice(0, 240) : null,
  };
}

export default function EventPrep({ event, city, field, level }: { event: NetEvent; city: string; field?: string; level?: string }) {
  const saved = useLatestSaved<unknown>("event_prep", event.url);
  const forget = useForgetSaved();
  const [fresh, setFresh] = useState<Prep | null>(null);
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const prep = fresh ?? readSaved(saved.data?.payload, event.url, field);

  if (!CAREER_COACH_AVAILABLE) return null;

  const write = async () => {
    setWriting(true);
    setFailure(null);
    try {
      const res = await careerCoach.prepEvent({
        ...(field && { field }),
        ...(level && { seniority: level }),
        event: refOf(event, city),
      });
      setFresh(res.prep);
      void forget("event_prep");
    } catch (e) {
      setFailure(coachMessage(e, "The coach couldn't get this ready just now. Try again in a moment."));
    } finally {
      setWriting(false);
    }
  };

  return (
    <section className="nt-prep" aria-busy={writing}>
      <h3 className="nt-detail__h">Get ready</h3>
      {writing ? (
        <Writing />
      ) : prep ? (
        <div className="nt-prep__card">
          <div className="nt-prep__say">
            <p className="nt-prep__label">
              <MessageSquareQuote className="h-4 w-4" aria-hidden /> When someone asks what you do
            </p>
            <Practice text={prep.intro} fresh={Boolean(fresh)} />
          </div>
          {prep.questions.length > 0 && (
            <div>
              <p className="nt-prep__label">Ask them</p>
              <ol className="nt-prep__asks">
                {prep.questions.map((q, i) => (
                  <motion.li
                    key={`${i}:${q}`}
                    initial={fresh ? { opacity: 0, x: -10 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + i * 0.12, duration: 0.3 }}
                  >
                    {q}
                  </motion.li>
                ))}
              </ol>
            </div>
          )}
          {prep.beforeYouGo && (
            <p className="nt-prep__before">
              <Search className="h-4 w-4" aria-hidden />
              <span>
                <b>Before you go:</b> {prep.beforeYouGo}
              </span>
            </p>
          )}
          {prep.missing && (
            <p className="nt-prep__missing">
              <b>To make it stronger:</b> {prep.missing}
            </p>
          )}
          <button type="button" className="st-textbtn nt-prep__again" onClick={() => void write()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Write it again
          </button>
        </div>
      ) : (
        <div className="nt-prep__offer">
          <p>What to say when someone asks what you do, three questions to ask, and one thing to look up first, from your résumé.</p>
          <button type="button" className="cc-action cc-action--sm" onClick={() => void write()}>
            <Sparkles className="h-4 w-4" aria-hidden /> Get ready
          </button>
        </div>
      )}
      {failure && <p className="st-note st-note--warn">{failure}</p>}
    </section>
  );
}

/** What the coach is doing while it writes, one step after another. */
const STEPS = ["Reading your résumé", "Reading the listing", "Writing what to say"];

function Writing() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="nt-prep__writing" role="status">
      <ol className="nt-prep__steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? "is-done" : i === step ? "is-now" : undefined}>
            {i < step ? <Check className="h-3.5 w-3.5" aria-hidden /> : i === step ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <span aria-hidden />}
            {s}
          </li>
        ))}
      </ol>
      <span />
      <span />
      <span />
    </div>
  );
}

/** About 145 words a minute: a calm pace for saying it out loud. */
const WORDS_PER_SECOND = 2.4;

/**
 * The intro, with Copy and Practise it. Practising lights each word as it
 * should be said, with the seconds left on a ring; stopping, or the end,
 * says how long it takes at that pace.
 */
function Practice({ text, fresh }: { text: string; fresh: boolean }) {
  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const total = Math.max(5, Math.round(words.length / WORDS_PER_SECOND));
  const [phase, setPhase] = useState<"idle" | "on" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (phase !== "on") return;
    const start = performance.now();
    const t = setInterval(() => {
      const s = (performance.now() - start) / 1000;
      setElapsed(Math.min(s, total));
      if (s >= total) setPhase("done");
    }, 80);
    return () => clearInterval(t);
  }, [phase, total]);

  const said = Math.floor(elapsed * WORDS_PER_SECOND);
  return (
    <>
      {phase === "on" ? (
        <blockquote className="nt-prep__intro nt-prep__intro--prompt">
          <span className="sr-only">{text}</span>
          <span aria-hidden>
            {words.map((w, i) => (
              <span key={i} className={i < said ? "is-said" : i === said ? "is-now" : undefined}>
                {i < words.length - 1 ? `${w} ` : w}
              </span>
            ))}
          </span>
        </blockquote>
      ) : (
        <Words text={text} play={fresh && phase === "idle"} />
      )}
      <div className="nt-prep__say-acts">
        <CopyText text={text} />
        {phase === "on" ? (
          <button type="button" className="nt-act nt-practice is-on" onClick={() => setPhase("done")}>
            <Ring left={1 - elapsed / total} />
            <span>{Math.max(0, Math.ceil(total - elapsed))}s · Stop</span>
          </button>
        ) : (
          <button
            type="button"
            className="nt-act nt-practice"
            onClick={() => {
              setElapsed(0);
              setPhase("on");
            }}
          >
            <Timer className="nt-act__icon" aria-hidden /> {phase === "done" ? "Again" : "Practise it"}
          </button>
        )}
        {phase === "done" && <span className="nt-prep__pace">About {total} seconds, said at a calm pace.</span>}
      </div>
    </>
  );
}

/** The time left, as a ring that empties. */
function Ring({ left }: { left: number }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg className="nt-ring" viewBox="0 0 18 18" width="16" height="16" aria-hidden>
      <circle cx="9" cy="9" r={r} className="nt-ring__track" />
      <circle cx="9" cy="9" r={r} className="nt-ring__left" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, left))} />
    </svg>
  );
}

/** The intro, word by word the first time it arrives. */
function Words({ text, play }: { text: string; play: boolean }) {
  const reduce = useReducedMotion();
  if (!play || reduce) return <blockquote className="nt-prep__intro">{text}</blockquote>;
  return (
    <blockquote className="nt-prep__intro">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(/(\s+)/).map((w, i) =>
          /^\s+$/.test(w) ? (
            w
          ) : (
            <motion.span
              key={i}
              className="inline-block"
              initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: i * 0.018, duration: 0.25 }}
            >
              {w}
            </motion.span>
          ),
        )}
      </span>
    </blockquote>
  );
}

/** Copies a piece of text, and says so for a moment. */
export function CopyText({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, flash] = useDone(2000);
  return (
    <button type="button" className={`nt-act${done ? " is-done" : ""}`} onClick={() => void navigator.clipboard?.writeText(text).then(flash, () => undefined)}>
      {done ? <Check className="nt-act__icon nt-pop" aria-hidden /> : <Copy className="nt-act__icon" aria-hidden />}
      <span aria-live="polite">{done ? "Copied" : label}</span>
    </button>
  );
}
