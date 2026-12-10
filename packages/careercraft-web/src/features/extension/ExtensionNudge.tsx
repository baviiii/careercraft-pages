/**
 * Telling people the browser button exists, in two sizes.
 *
 *  ExtensionCard: a slim card for Home and an empty tracker. Says what it does,
 *                 links to the store, and "Not now" quietens every mention.
 *  ExtensionHint: one line, for the places a job ad gets pasted by hand.
 *
 * Both draw nothing unless useExtensionPrompt() says so, so they can sit on a
 * page unconditionally. See useExtension.ts for when that is.
 */
import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Plus, Puzzle } from "lucide-react";

import { EXTENSION_BOARDS } from "./constants";
import { useExtensionPrompt } from "./useExtension";
import "./extension.css";

export function ExtensionCard() {
  const { show, dismiss, storeUrl } = useExtensionPrompt();
  // They've opened the store. A page that's already open isn't told about a
  // new extension until it reloads, so the card says to refresh.
  const [opened, setOpened] = useState(false);

  if (!show) return null;

  return (
    <motion.section
      className="ext-card"
      aria-label="The Faircopy browser button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
    >
      {/* A job page with the button on it. Decoration only. */}
      <span className="ext-card__art" aria-hidden>
        <span className="ext-win">
          <span className="ext-win__dots">
            <i />
            <i />
            <i />
          </span>
          <span className="ext-win__line ext-win__line--head" />
          <span className="ext-win__line" />
          <span className="ext-win__line ext-win__line--short" />
          <span className="ext-win__pill">
            <Plus strokeWidth={3.5} />
            Add
          </span>
        </span>
      </span>

      <div className="ext-card__body">
        <p className="ext-card__kicker">Browser button</p>
        <h2 className="ext-card__title">Save jobs while you browse.</h2>
        <p className="ext-card__text" aria-live="polite">
          {opened
            ? "The store opened in a new tab. Add the button there, then refresh this page."
            : `Open a job on ${EXTENSION_BOARDS} and Faircopy offers to add it to your tracker, full ad included.`}
        </p>
      </div>

      <div className="ext-card__actions">
        {opened ? (
          <button type="button" className="cc-action cc-action--sm" onClick={() => window.location.reload()}>
            Refresh this page
          </button>
        ) : (
          <a
            className="cc-action cc-action--sm"
            href={storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpened(true)}
          >
            Get the browser button
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
        <button type="button" className="ext-card__later" onClick={dismiss}>
          Not now
        </button>
      </div>
    </motion.section>
  );
}

/** One quiet line beside a place a job ad is pasted by hand. */
export function ExtensionHint({ children }: { children: ReactNode }) {
  const { show, storeUrl } = useExtensionPrompt();
  if (!show) return null;

  return (
    <p className="ext-hint">
      <Puzzle aria-hidden />
      <span>
        {children}{" "}
        <a href={storeUrl} target="_blank" rel="noopener noreferrer">
          Get the browser button
        </a>
      </span>
    </p>
  );
}
