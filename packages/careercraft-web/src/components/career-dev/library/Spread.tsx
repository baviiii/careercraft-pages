/**
 * An item taken off the shelf: a two-page spread. The left page is the thing
 * itself: its cover or picture, what it is, its facts (length, level, price,
 * certificate, rating) and its own description, all from its source, which
 * gaps it's for, and its library card, date-stamped when it was saved,
 * started and finished. The right page is why it's on this learner's shelf,
 * what they'll be able to do after it, how long it takes, where to start, and
 * where it came from.
 */
import { forwardRef, useState, type CSSProperties } from "react";

import { ResourceProgress } from "@/features/interview/components/ResourceProgress";
import type { ResourceStatus } from "@/features/interview/lib/practiceData";
import { publishedYear } from "../study/dates";
import { KIND_LABEL, WHEN_LABEL, costLabel, factRows, gapColor, type LibItem } from "./items";

const KIND_TONE: Record<LibItem["kind"], string> = {
  book: "clay",
  guide: "cobalt",
  course: "sage",
  practice: "wheat",
  docs: "slate",
  official: "sage",
  australian: "sage",
};

/** Who the description on the left page is quoting. */
function ownWordsFrom(item: LibItem): string {
  if (item.kind === "book" && item.book) return "From Open Library";
  if (item.facts?.provider && /catalogue/.test(item.checked)) return `From ${item.facts.provider}`;
  return `From ${item.site || "its page"}`;
}
const WHEN_TONE = { now: "cobalt", next: "wheat", later: "slate" } as const;

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** "3 DEC", as a date stamp prints it. */
function stamp(iso: string | undefined): string | null {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? `${d.getDate()} ${MONTHS[d.getMonth()]}` : null;
}

export interface CardDates {
  saved?: string;
  started?: string;
  finished?: string;
}

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export const Spread = forwardRef<
  HTMLElement,
  {
    item: LibItem;
    gapNames: string[];
    status?: ResourceStatus;
    rating: number | null;
    dates: CardDates;
    /** The card stamp just made, to bring it down with a thump. */
    justStamped?: ResourceStatus;
    opening: boolean;
    onStatus: (status: ResourceStatus | undefined, reverted?: boolean) => void;
    onClose: () => void;
  }
>(function Spread({ item, gapNames, status, rating, dates, justStamped, opening, onStatus, onClose }, ref) {
  // Open Library has no picture for some covers, and is sometimes down; a page's own
  // picture can be gone too. Then the drawn cover.
  const [coverFailed, setCoverFailed] = useState(false);
  const [pictureFailed, setPictureFailed] = useState(false);
  const cost = costLabel(item.cost, item.kind);
  const facts = factRows(item);
  const picture = item.kind !== "book" && item.facts?.image && !pictureFailed ? item.facts.image : null;
  const meta =
    item.kind === "book"
      ? [item.by, item.book?.year ? `first published ${item.book.year}` : null].filter(Boolean).join(" · ")
      : [item.by, publishedYear(item.publishedDate)].filter(Boolean).join(" · ");
  // Earlier kits linked a book's free copy itself; since v3 a book opens on its Open Library
  // page, which offers the right edition to borrow or read.
  const copyIsLink = Boolean(item.book?.freeCopy && item.url === item.book.freeCopy);
  const link =
    item.kind === "book"
      ? copyIsLink
        ? "Read the free copy"
        : item.book?.freeCopy
          ? "Read it free on Open Library"
          : "Find it in Open Library"
      : `Open it on ${item.site || host(item.url)}`;
  const cell = (key: keyof CardDates, label: string, mark: ResourceStatus) => {
    const when = stamp(dates[key]);
    return (
      <div>
        <span>{label}</span>
        <b>
          {when && (
            <i className={`lb-ds${key === "finished" ? " fin" : ""}${justStamped === mark ? " just" : ""}`}>{when}</i>
          )}
        </b>
      </div>
    );
  };

  return (
    <article
      ref={ref}
      id="lb-spread"
      tabIndex={-1}
      className={`lb-spread${opening ? " opening" : ""}`}
      aria-labelledby="lb-spread-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="lb-pg lb-pg--l">
        <div className="lb-head">
          {item.book?.coverId && !coverFailed ? (
            <img
              className="lb-cover"
              style={{ "--c": item.look.color } as CSSProperties}
              src={`https://covers.openlibrary.org/b/id/${item.book.coverId}-M.jpg`}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
            />
          ) : picture ? (
            <img
              className="lb-thumb"
              style={{ "--c": item.look.color } as CSSProperties}
              src={picture}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setPictureFailed(true)}
            />
          ) : (
            <div className={`lb-fcover${item.look.dark ? " dark" : ""}`} style={{ "--c": item.look.color } as CSSProperties} aria-hidden>
              <span>{item.look.text}</span>
              <small>{item.by}</small>
            </div>
          )}
          <div className="min-w-0">
            <h3 id="lb-spread-title" className="lb-title">
              {item.title}
            </h3>
            {meta && <p className="lb-by">{meta}</p>}
            <p className="lb-pills">
              <span className={`st-pill st-tone-${KIND_TONE[item.kind]}`}>{KIND_LABEL[item.kind]}</span>
              {cost && <span className="st-pill">{cost}</span>}
              <span className={`st-pill st-tone-${WHEN_TONE[item.when]}`}>{WHEN_LABEL[item.when]}</span>
            </p>
          </div>
        </div>

        {item.what && <p className="lb-what">{item.what}</p>}

        {facts.length > 0 && (
          <dl className="lb-facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {item.gaps.length > 0 && (
          <p className="lb-helps">
            {item.gapPick ? "For" : "Helps with"}
            {item.gaps.map((n) => (
              <span key={n} className="lb-gpill" style={{ "--g": gapColor(n) } as CSSProperties}>
                <i>{n}</i>
                {gapNames[n - 1]}
              </span>
            ))}
          </p>
        )}

        <div className="lb-lcard" aria-label="Your library card for it">
          <p className="lb-lcard__h">
            <span>Faircopy library</span>
            <span>{KIND_LABEL[item.kind]}</span>
          </p>
          <p className="lb-lcard__t">{item.title}</p>
          <div className="lb-lgrid">
            {cell("saved", "Saved", "saved")}
            {cell("started", "Started", "in_progress")}
            {cell("finished", "Finished", "completed")}
          </div>
        </div>

        <ResourceProgress
          resource={{ url: item.url, title: item.title, provider: item.by, skill: item.skill }}
          status={status}
          rating={rating}
          onChange={onStatus}
        />
      </div>

      <div className="lb-pg lb-pg--r">
        <button type="button" className="lb-x" onClick={onClose} aria-label="Put it back on the shelf">
          ×
        </button>
        {item.facts?.summary && (
          <blockquote className="lb-own">
            <small>{ownWordsFrom(item)}</small>
            <p>{item.facts.summary}</p>
            {item.facts.subjects && item.facts.subjects.length > 0 && (
              <span className="lb-subjects">
                {[...new Set(item.facts.subjects)].slice(0, 4).map((t) => (
                  <span key={t}>{t.slice(0, 40)}</span>
                ))}
              </span>
            )}
          </blockquote>
        )}
        <dl className="lb-qa">
          {item.why && (
            <div>
              <dt>Why you</dt>
              <dd>{item.why}</dd>
            </div>
          )}
          {item.get && (
            <div>
              <dt>You'll be able to</dt>
              <dd>{item.get}</dd>
            </div>
          )}
          {item.effort && (
            <div>
              <dt>Effort</dt>
              <dd>{item.effort}</dd>
            </div>
          )}
          {item.use && (
            <div>
              <dt>How to use it</dt>
              <dd>{item.use}</dd>
            </div>
          )}
        </dl>
        {item.tip && (
          <p className="lb-tip">
            <small>From this page</small>
            <em>{item.tip}</em>
          </p>
        )}
        <div className="lb-foot">
          <a className="lb-open" href={item.url} target="_blank" rel="noreferrer">
            {link} ↗
          </a>
          {copyIsLink && item.book && (
            <a className="lb-borrow" href={item.book.page} target="_blank" rel="noreferrer">
              Or borrow it: Open Library
            </a>
          )}
        </div>
        <p className="lb-checked">{item.checked}</p>
      </div>
    </article>
  );
});
