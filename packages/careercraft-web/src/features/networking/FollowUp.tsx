/**
 * After an event in Your plan: did you go, and who did you meet? For each
 * person, a short note to send with a LinkedIn invitation, written by the
 * coach from your own notes (interview-coach-mcp follow_up_event, one model
 * call) and kept with the plan, so it's still there when you come back to
 * send it. You can change any note before you copy it, and mark it sent once
 * it's gone, which ticks it off.
 */
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Loader2, PenLine, RotateCcw, Send, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

import { CAREER_COACH_AVAILABLE, careerCoach } from "@/lib/careerCoach";
import { coachMessage } from "@/lib/useCoachBuild";

import { CopyText } from "./EventPrep";
import { refOf } from "./events";
import { PEOPLE_MAX, usePlanActions, type EventPlan, type PlanPerson } from "./plans";

/** A note's length: short enough to go with a LinkedIn invitation (interview-coach-mcp NOTE_CHARS). */
const NOTE_CHARS = 200;

interface Row extends PlanPerson {
  key: number;
}

const linkedInSearch = (name: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(name)}`;

export default function FollowUp({ plan, field }: { plan: EventPlan; field?: string }) {
  const { settle, drop } = usePlanActions();
  const say = (change: Promise<void>) => change.catch(() => toast.error("Couldn't save that. Try again."));

  if (plan.status === "going") {
    return (
      <section className="nt-follow">
        <h3 className="nt-detail__h">How did it go?</h3>
        <div className="nt-follow__ask">
          <button type="button" className="cc-action cc-action--sm" onClick={() => void say(settle(plan.url, "went"))}>
            I went
          </button>
          <button type="button" className="cc-action cc-action--ghost cc-action--sm" onClick={() => void say(settle(plan.url, "missed"))}>
            I didn't make it
          </button>
        </div>
      </section>
    );
  }
  if (plan.status === "missed") {
    return (
      <p className="nt-follow__missed">
        You didn't make this one.{" "}
        <button type="button" className="st-textbtn" onClick={() => void say(settle(plan.url, "went"))}>
          I did go
        </button>
        {" · "}
        <button type="button" className="st-textbtn" onClick={() => void say(drop(plan.url))}>
          Take it out of your plan
        </button>
      </p>
    );
  }
  return <People plan={plan} field={field} />;
}

function People({ plan, field }: { plan: EventPlan; field?: string }) {
  const { keepPeople } = usePlanActions();
  const next = useRef(0);
  const row = (p: PlanPerson): Row => ({ ...p, key: next.current++ });
  const [rows, setRows] = useState<Row[]>(() => (plan.people.length ? plan.people.map(row) : [row({ name: "" })]));
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const keep = (list: Row[]) => {
    const people = list
      .filter((r) => r.name.trim())
      .map((r): PlanPerson => ({
        name: r.name.trim(),
        ...(r.notes?.trim() && { notes: r.notes.trim() }),
        ...(r.draft !== undefined && { draft: r.draft }),
        ...(r.sent && { sent: true }),
      }));
    void keepPeople(plan.url, people).catch(() => toast.error("Couldn't save who you met. Try again."));
  };
  const change = (key: number, patch: Partial<PlanPerson>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const toggleSent = (key: number) => {
    const updated = rows.map((r) => (r.key === key ? { ...r, sent: !r.sent } : r));
    setRows(updated);
    keep(updated);
  };
  const remove = (key: number) => {
    const left = rows.filter((r) => r.key !== key);
    setRows(left.length ? left : [row({ name: "" })]);
    keep(left);
  };

  const write = async (targets: Row[]) => {
    setWriting(true);
    setFailure(null);
    try {
      const { notes } = await careerCoach.followUpEvent({
        ...(field && { field }),
        event: refOf(plan.event, plan.event.city),
        people: targets.map((r) => ({ name: r.name.trim(), ...(r.notes?.trim() && { note: r.notes.trim() }) })),
      });
      // Each note back to the row it was written for: by name, in order, so two people with one name each get their own.
      const byName = new Map<string, string[]>();
      for (const n of notes) byName.set(n.name, [...(byName.get(n.name) ?? []), n.note]);
      const written = new Map(targets.flatMap((r) => {
        const note = byName.get(r.name.trim())?.shift();
        return note ? [[r.key, note] as const] : [];
      }));
      const updated = rows.map((r) => (written.has(r.key) ? { ...r, draft: written.get(r.key) } : r));
      setRows(updated);
      keep(updated);
      if (written.size < targets.length) setFailure("The coach skipped someone. Try again for them.");
    } catch (e) {
      setFailure(coachMessage(e, "The coach couldn't write these just now. Try again in a moment."));
    } finally {
      setWriting(false);
    }
  };

  const waiting = rows.filter((r) => r.name.trim() && r.draft === undefined);
  const drafted = rows.filter((r) => r.draft !== undefined).length;
  const sent = rows.filter((r) => r.draft !== undefined && r.sent).length;

  return (
    <section className="nt-follow">
      <h3 className="nt-detail__h">Who did you meet?</h3>
      <p className="nt-follow__lede">Their name and what you talked about. The coach writes each of them a short note to send with a LinkedIn invitation.</p>
      {drafted > 0 && (
        <div className="nt-follow__progress" role="status">
          <span>
            {sent === drafted ? "Every note sent" : `${sent} of ${drafted} ${drafted === 1 ? "note" : "notes"} sent`}
          </span>
          <span className="nt-follow__bar" aria-hidden>
            <motion.span initial={false} animate={{ width: `${(sent / drafted) * 100}%` }} transition={{ type: "spring", stiffness: 220, damping: 28 }} />
          </span>
        </div>
      )}
      <ul className="nt-people">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li
              key={r.key}
              className="nt-person"
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2 }}
            >
              <div className="nt-person__fields">
                <input
                  className="nt-field nt-field--name"
                  value={r.name}
                  maxLength={80}
                  placeholder="Their name"
                  aria-label="Their name"
                  disabled={writing}
                  onChange={(e) => change(r.key, { name: e.target.value })}
                  onBlur={() => keep(rows)}
                />
                <input
                  className="nt-field"
                  value={r.notes ?? ""}
                  maxLength={300}
                  placeholder="What you talked about (optional)"
                  disabled={writing}
                  aria-label={`What you talked about with ${r.name.trim() || "them"}`}
                  onChange={(e) => change(r.key, { notes: e.target.value })}
                  onBlur={() => keep(rows)}
                />
                <button type="button" className="nt-person__remove" disabled={writing} aria-label={`Remove ${r.name.trim() || "this person"}`} onClick={() => remove(r.key)}>
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              {r.draft !== undefined && r.sent && (
                <motion.div className="nt-note nt-note--sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
                  <SentTick />
                  <span>Note sent to {r.name.trim().split(/\s+/)[0]}</span>
                  <button type="button" className="st-textbtn" disabled={writing} onClick={() => toggleSent(r.key)}>
                    Undo
                  </button>
                </motion.div>
              )}
              {r.draft !== undefined && !r.sent && (
                <motion.div className="nt-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.25 }}>
                  <textarea
                    className="nt-field nt-note__text"
                    value={r.draft}
                    rows={3}
                    maxLength={600}
                    disabled={writing}
                    aria-label={`Your note to ${r.name.trim() || "them"}`}
                    onChange={(e) => change(r.key, { draft: e.target.value })}
                    onBlur={() => keep(rows)}
                  />
                  <div className="nt-note__foot">
                    <span className={`nt-note__count${r.draft.length > NOTE_CHARS ? " is-over" : ""}`}>
                      {r.draft.length}/{NOTE_CHARS}
                      {r.draft.length > NOTE_CHARS && " · shorten it to fit"}
                    </span>
                    <CopyText text={r.draft} />
                    <a className="nt-act" href={linkedInSearch(r.name.trim())} target="_blank" rel="noreferrer">
                      Find on LinkedIn <ArrowUpRight className="nt-act__icon" aria-hidden />
                    </a>
                    <button type="button" className="nt-act" disabled={writing} onClick={() => toggleSent(r.key)}>
                      <Send className="nt-act__icon" aria-hidden /> Mark as sent
                    </button>
                    {CAREER_COACH_AVAILABLE && (
                      <button type="button" className="st-textbtn" disabled={writing} onClick={() => void write([r])}>
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Write again
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="nt-follow__acts">
        {rows.length < PEOPLE_MAX && (
          <button type="button" className="nt-act" disabled={writing} onClick={() => setRows((rs) => [...rs, row({ name: "" })])}>
            <UserPlus className="nt-act__icon" aria-hidden /> Someone else
          </button>
        )}
        {CAREER_COACH_AVAILABLE && waiting.length > 0 && (
          <button type="button" className="cc-action cc-action--sm" disabled={writing} onClick={() => void write(waiting)}>
            {writing ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <PenLine className="h-4 w-4" aria-hidden />}
            {writing ? "Writing…" : waiting.length === 1 ? `Write a note to ${waiting[0]!.name.trim().split(/\s+/)[0]}` : `Write ${waiting.length} notes`}
          </button>
        )}
      </div>
      {failure && <p className="st-note st-note--warn">{failure}</p>}
    </section>
  );
}

/** A tick drawn in, for a note that's gone. */
function SentTick() {
  return (
    <span className="nt-note__tick" aria-hidden>
      <svg viewBox="0 0 24 24" width="16" height="16">
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
        />
      </svg>
    </span>
  );
}
