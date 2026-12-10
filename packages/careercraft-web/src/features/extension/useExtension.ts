/**
 * Should the site mention the browser button to this person right now?
 *
 * Yes only when all of these hold:
 *  - the button has a store page to send them to (constants.ts),
 *  - they're on a computer, in a browser that takes Chrome Web Store
 *    extensions (Chrome, Edge, Brave, Opera: not a phone, Firefox or Safari),
 *  - it isn't installed already (the extension marks <html>),
 *  - they haven't said "not now" in the last 60 days.
 *
 * The answer is read after the page loads, never while it's being prerendered,
 * so a server-built page and the first browser render always match.
 */
import { useCallback, useSyncExternalStore } from "react";

import { EXTENSION_MARKER, EXTENSION_STORE_URL } from "./constants";

const DISMISSED_KEY = "cc-extension-dismissed";
const QUIET_DAYS = 60;

interface UserAgentData {
  mobile: boolean;
  brands: ReadonlyArray<{ brand: string }>;
}

/** Chromium on a computer. `userAgentData` only exists in Chromium browsers. */
export function isDesktopChromium(): boolean {
  const data = (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData;
  return Boolean(data && !data.mobile && data.brands.some((b) => b.brand === "Chromium"));
}

/** The extension's marker is on the page (it sets it before this code runs). */
export function extensionInstalled(): boolean {
  return document.documentElement.hasAttribute(EXTENSION_MARKER);
}

/* Said "not now" this visit, for browsers that won't let us store anything. */
let hiddenThisVisit = false;
const listeners = new Set<() => void>();

function saidNotNow(): boolean {
  if (hiddenThisVisit) return true;
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && Date.now() - at < QUIET_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab said "not now".
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

const canShow = () =>
  EXTENSION_STORE_URL.startsWith("https://") && isDesktopChromium() && !extensionInstalled() && !saidNotNow();

export function useExtensionPrompt() {
  const show = useSyncExternalStore(subscribe, canShow, () => false);

  /** "Not now": every mention of the button goes quiet, on every page, for 60 days. */
  const dismiss = useCallback(() => {
    hiddenThisVisit = true;
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      /* storage blocked: it stays hidden until the page is reloaded */
    }
    listeners.forEach((l) => l());
  }, []);

  return { show, dismiss, storeUrl: EXTENSION_STORE_URL };
}
