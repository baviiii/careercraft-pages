/**
 * Scroll an element to the top of the view, and keep it there while the page
 * above it is still filling in (data arriving late, sections opening), until
 * it settles or the person scrolls for themselves. For arriving at one spot
 * on a page that is still loading, where a single scrollIntoView lands, then
 * gets pushed out of view by what loads above it.
 *
 * Returns a function that stops holding early.
 */
export function settleScroll(el: HTMLElement, holdMs = 4000): () => void {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const started = performance.now();
  let frame = 0;
  let done = false;

  // The person taking over ends it: their scroll wins.
  const takeover = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const stop = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    takeover.forEach((type) => window.removeEventListener(type, stop));
  };
  takeover.forEach((type) => window.addEventListener(type, stop, { passive: true }));

  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  const hold = () => {
    if (done || !el.isConnected) return stop();
    const elapsed = performance.now() - started;
    // Once the first, smooth scroll has had time to land, put the element
    // back wherever something above it has moved it.
    if (elapsed > 700) {
      const want = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      const off = el.getBoundingClientRect().top - want;
      if (Math.abs(off) > 4) window.scrollBy({ top: off, behavior: "auto" });
    }
    if (elapsed < holdMs) frame = requestAnimationFrame(hold);
    else stop();
  };
  frame = requestAnimationFrame(hold);
  return stop;
}
