/**
 * The v2 scroll pages (landing, collection stories, The Scent Society) drive the page's scroll themselves. Left
 * through a link, the next page opened where the old one was, and the browser's scroll anchoring then carried it to
 * its foot while its pictures loaded: a product opened on "Complete the collection" (owner 2027-01-02). On leaving,
 * the next page starts at the top (held for its first frames while it paints, anchoring off meanwhile), unless the
 * shopper went Back or Forward, where the browser restores their place, or scrolls themselves.
 */
let wentBack = 0;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    wentBack = performance.now();
  });
}

/** How long the next page is held at the top while it paints and its pictures load (ms). */
const HOLD_MS = 900;

/** Call when a v2 scroll page unmounts, after its smooth scrolling has stopped. */
export function leaveAtTop(): void {
  if (typeof window === "undefined") return;
  if (performance.now() - wentBack < 1500) return;
  const root = document.documentElement;
  const before = root.style.overflowAnchor;
  root.style.overflowAnchor = "none";
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    root.style.overflowAnchor = before;
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => window.removeEventListener(t, stop));
  };
  // The shopper's own scroll or tap ends the hold at once.
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => window.addEventListener(t, stop, { passive: true }));
  const t0 = performance.now();
  const tick = () => {
    if (stopped) return;
    // A link to a section of the next page (#id) keeps its own place.
    if (!window.location.hash && window.scrollY !== 0) window.scrollTo(0, 0);
    if (performance.now() - t0 < HOLD_MS) requestAnimationFrame(tick);
    else stop();
  };
  tick();
}
