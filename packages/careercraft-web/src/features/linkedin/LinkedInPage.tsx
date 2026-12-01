/**
 * Craft → LinkedIn (/linkedin): the learner's LinkedIn profile, written for
 * the job they're going for. They pick a résumé from My Résumés and can add
 * their LinkedIn as it is now (LinkedIn's "Save to PDF", read here in the
 * browser, or pasted); the coach writes headlines, the About, each job,
 * skills and Open to work titles, and with their LinkedIn, what to fix on it
 * (interview-coach-mcp write_linkedin). LinkedIn lets no app write to a
 * profile, so the page is for copying each part across (ProfileDraft).
 *
 * Saved by the coach against the job, so the page opens on the last one
 * written. The texts it was written from aren't kept.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileUp, Loader2, PenLine, X } from "lucide-react";

import CraftAppLayout from "@/components/craft/CraftAppLayout";
import { CraftButton } from "@/components/craft/AppPrimitives";
import ActiveRoleProvider from "@/components/career-dev/ActiveRoleProvider";
import TargetRoleChip from "@/components/career-dev/TargetRoleChip";
import { GrowAccent, GrowHero, GrowRise } from "@/components/grow/GrowShell";
import { resumeContentToText } from "@/features/cover-letter/lib/resumeText";
import { useActiveRole } from "@/hooks/useActiveRole";
import { supabase } from "@/integrations/supabase/client";
import { CAREER_COACH_AVAILABLE, careerCoach } from "@/lib/careerCoach";
import { realNameOf } from "@/lib/names";
import { savedAgo, useForgetSaved, useLatestSaved } from "@/lib/savedResults";
import { coachMessage } from "@/lib/useCoachBuild";

import { readDraft, readSaved, SOURCE_MAX, type SavedDraft } from "./draft";
import ProfileDraft, { OnLinkedIn } from "./ProfileDraft";
import "./linkedin.css";

const NO_RESUME = "__none__";

export default function LinkedInPage() {
  return (
    <ActiveRoleProvider>
      <LinkedInView />
    </ActiveRoleProvider>
  );
}

function LinkedInView() {
  const { role, level, loading } = useActiveRole();
  const field = role ?? undefined;

  return (
    <CraftAppLayout
      topBarLeft={
        <div className="cc-label-sm text-[color:var(--cc-ash)]">LinkedIn</div>
      }
    >
      <GrowHero
        tone="cobalt"
        eyebrow="LinkedIn profile"
        title={
          <>
            Your LinkedIn, written <GrowAccent>for the job.</GrowAccent>
          </>
        }
      >
        <p className="mt-4 max-w-xl cc-font-sans text-[15px] leading-relaxed text-[color:var(--cc-ink-soft)]">
          From your résumé, part by part. LinkedIn doesn't let any app change
          your profile, so you copy each part across.
        </p>
      </GrowHero>

      <GrowRise>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <TargetRoleChip />
        </div>
      </GrowRise>

      <GrowRise delay={0.12}>
        <div className="mt-6 pb-16">
          {loading ? (
            <div className="gr-wait" aria-busy="true" aria-label="Loading" />
          ) : !field ? (
            <p className="cc-body-sm text-[color:var(--cc-ash)]">
              Pick the job you're going for above, and this page writes your
              LinkedIn for it.
            </p>
          ) : (
            <LinkedInDesk
              key={`${field}|${level ?? ""}`}
              field={field}
              level={level ?? undefined}
            />
          )}
        </div>
      </GrowRise>
    </CraftAppLayout>
  );
}

interface ResumeOption {
  id: string;
  name: string;
  content: unknown;
}

function useResumeOptions() {
  return useQuery({
    queryKey: ["linkedin-resumes"],
    queryFn: async (): Promise<ResumeOption[]> => {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, name, content")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ResumeOption[];
    },
    staleTime: 60_000,
  });
}

/** The name on their account, for the card at the top of the draft. */
function useAccountName() {
  const [name, setName] = useState("");
  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata ?? {};
      if (alive) setName(realNameOf(meta.full_name, meta.name));
    });
    return () => {
      alive = false;
    };
  }, []);
  return name;
}

function LinkedInDesk({ field, level }: { field: string; level?: string }) {
  const resumes = useResumeOptions();
  const name = useAccountName();
  const saved = useLatestSaved<unknown>("linkedin_profile", field);
  const forgetSaved = useForgetSaved();
  const [picked, setPicked] = useState<string | null>(null);
  const [linkedin, setLinkedin] = useState("");
  const [pasting, setPasting] = useState(false);
  const [readingPdf, setReadingPdf] = useState(false);
  const [pdfNote, setPdfNote] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fresh, setFresh] = useState<SavedDraft | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const options = resumes.data ?? [];
  // The newest résumé, until they pick another (or none).
  const resumeId = picked ?? options[0]?.id ?? NO_RESUME;
  const resume = options.find((r) => r.id === resumeId) ?? null;
  const resumeText = useMemo(
    () => (resume ? resumeContentToText(resume.content).trim() : ""),
    [resume],
  );
  const shown = fresh ?? readSaved(saved.data?.payload);
  const ready =
    (resumeText.length > 0 || linkedin.trim().length > 0) &&
    !writing &&
    !readingPdf;

  const readPdf = async (file: File) => {
    setPdfNote(null);
    setReadingPdf(true);
    try {
      const { pdfText } = await import("./pdfText");
      const words = await pdfText(file);
      if (words.length < 40) {
        setPdfNote(
          "That PDF has no words we can read. Use the one LinkedIn makes (Save to PDF), or paste your profile instead.",
        );
        return;
      }
      setLinkedin(words.slice(0, SOURCE_MAX));
      setPdfNote(
        words.length > SOURCE_MAX
          ? `Read ${file.name}. It's long, so only the first ${SOURCE_MAX.toLocaleString("en-AU")} characters go to the coach.`
          : `Read ${file.name}.`,
      );
    } catch {
      setPdfNote(
        "That file couldn't be read as a PDF. Try LinkedIn's Save to PDF again, or paste your profile instead.",
      );
    } finally {
      setReadingPdf(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const write = async () => {
    const li = linkedin.trim().slice(0, SOURCE_MAX);
    const text = resumeText.slice(0, SOURCE_MAX);
    setWriting(true);
    setFailure(null);
    try {
      const res = await careerCoach.writeLinkedIn({
        field,
        ...(level && { seniority: level }),
        ...(text &&
          resume && { resume: text, resumeName: resume.name.slice(0, 120) }),
        ...(li && { linkedin: li }),
      });
      const draft = readDraft(res.linkedin);
      if (!draft) throw new Error("empty");
      setFresh({
        linkedin: draft,
        from: res.from,
        writtenAt: new Date().toISOString(),
      });
      void forgetSaved("linkedin_profile");
    } catch (e) {
      setFailure(
        coachMessage(
          e,
          "The coach couldn't write this just now. Try again in a moment.",
        ),
      );
    } finally {
      setWriting(false);
    }
  };

  return (
    <div className="cc-li grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="space-y-6 lg:col-span-5">
        <section
          className="li-source cc-surface"
          aria-label="What to write it from"
        >
          <div>
            <p className="li-step">
              <span>1</span> Your résumé
            </p>
            {resumes.isLoading ? (
              <div
                className="li-wait"
                aria-busy="true"
                aria-label="Loading your résumés"
              />
            ) : options.length > 0 ? (
              <select
                id="li-resume"
                aria-label="Résumé"
                className="cc-select"
                value={resumeId}
                onChange={(e) => setPicked(e.target.value)}
              >
                {options.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
                <option value={NO_RESUME}>No résumé: just my LinkedIn</option>
              </select>
            ) : (
              <p className="li-small">
                No résumé saved yet.{" "}
                <Link to="/builder">Make one in the Résumé Builder</Link>, or
                add your LinkedIn below and it's written from that.
              </p>
            )}
          </div>

          <div>
            <p className="li-step">
              <span>2</span> Your LinkedIn as it is now <em>optional</em>
            </p>
            <p className="li-small">
              Add it to see what to fix, and so nothing on it gets lost. On your
              LinkedIn profile, open Resources (or More) and choose Save to PDF.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void readPdf(file);
              }}
            />
            {linkedin ? (
              <div className="li-given">
                <div className="li-given__head">
                  <span>
                    Your LinkedIn · {linkedin.length.toLocaleString("en-AU")}{" "}
                    characters
                  </span>
                  <button
                    type="button"
                    className="li-iconbtn"
                    aria-label="Remove your LinkedIn"
                    onClick={() => {
                      setLinkedin("");
                      setPdfNote(null);
                      setPasting(false);
                    }}
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <textarea
                  aria-label="Your LinkedIn as it is now"
                  className="li-textarea"
                  value={linkedin}
                  maxLength={SOURCE_MAX}
                  onChange={(e) => setLinkedin(e.target.value)}
                  rows={6}
                />
              </div>
            ) : pasting ? (
              <textarea
                aria-label="Your LinkedIn as it is now"
                className="li-textarea"
                placeholder="Paste your headline, About and jobs from LinkedIn."
                value={linkedin}
                maxLength={SOURCE_MAX}
                onChange={(e) => setLinkedin(e.target.value)}
                rows={6}
                autoFocus
              />
            ) : (
              <div className="li-adds">
                <button
                  type="button"
                  className="li-add"
                  onClick={() => fileRef.current?.click()}
                  disabled={readingPdf}
                >
                  {readingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <FileUp className="h-4 w-4" aria-hidden />
                  )}
                  {readingPdf ? "Reading the PDF" : "Add LinkedIn's PDF"}
                </button>
                <button
                  type="button"
                  className="li-textbtn"
                  onClick={() => setPasting(true)}
                >
                  or paste it
                </button>
              </div>
            )}
            {pdfNote && (
              <p className="li-small mt-2" role="status">
                {pdfNote}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <CraftButton
              onClick={() => void write()}
              disabled={!ready || !CAREER_COACH_AVAILABLE}
              className="w-full justify-center"
            >
              {writing ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <PenLine className="h-4 w-4" aria-hidden />
              )}
              {writing
                ? "Writing"
                : shown
                  ? "Write it again"
                  : "Write my LinkedIn"}
            </CraftButton>
            <p className="li-small">
              For {field}. Nothing is posted to LinkedIn, and what you add here
              isn't kept: only what the coach writes is saved.
            </p>
            {failure && (
              <p className="li-note li-note--warn" role="alert">
                {failure}
              </p>
            )}
          </div>
        </section>
        {/* Beside the draft on a wide screen; under it on a narrow one. */}
        {shown && !writing && (
          <div className="hidden lg:block">
            <OnLinkedIn draft={shown.linkedin} />
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        {writing ? (
          <Writing withLinkedIn={Boolean(linkedin.trim())} />
        ) : shown ? (
          <>
            <p className="li-small mb-4">
              {fresh
                ? "Just written"
                : shown.writtenAt
                  ? savedAgo(shown.writtenAt)
                  : "Saved earlier"}
              {shown.from.resume ? ` from ${shown.from.resume}` : ""}
              {shown.from.linkedin
                ? `${shown.from.resume ? " and" : " from"} your LinkedIn`
                : ""}
              .
            </p>
            <ProfileDraft
              key={shown.writtenAt}
              draft={shown.linkedin}
              name={name}
            />
            <div className="mt-[18px] lg:hidden">
              <OnLinkedIn draft={shown.linkedin} />
            </div>
          </>
        ) : saved.isLoading ? (
          <div
            className="li-wait li-wait--tall"
            aria-busy="true"
            aria-label="Loading"
          />
        ) : (
          <div className="li-empty">
            <p className="li-empty__title">What you'll get</p>
            <ul>
              <li>Three headlines that start with the job you want</li>
              <li>Your About, with the part people see before “see more”</li>
              <li>Each job rewritten for LinkedIn, with its skills</li>
              <li>Your skills in order, and titles for Open to work</li>
              <li>With your LinkedIn added: what to fix on it now</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Writing({ withLinkedIn }: { withLinkedIn: boolean }) {
  return (
    <div className="li-writing" role="status" aria-live="polite">
      <div className="li-writing__head">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <p className="li-writing__title">Writing your LinkedIn</p>
      </div>
      <ol className="li-writing__steps">
        <li>Reading your résumé{withLinkedIn ? " and your LinkedIn" : ""}</li>
        <li>Three headlines, and your About</li>
        <li>Each job, rewritten for LinkedIn</li>
        {withLinkedIn && <li>What to fix on your LinkedIn now</li>}
      </ol>
      <p className="li-small">Usually under a minute.</p>
    </div>
  );
}
