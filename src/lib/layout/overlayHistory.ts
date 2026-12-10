/**
 * Back closes the open sheet or dialog instead of leaving the page (UAE-G849).
 *
 * Opening an overlay adds a history entry for the same address (the current entry's state plus
 * `__overlay: <depth>`), so the browser's or phone's Back takes the shopper to the entry before it:
 * the overlay sees that and closes. Overlays nest (a Select's sheet inside the filters sheet): each
 * has a depth, and Back closes only the overlays deeper than the entry it lands on. Closing an
 * overlay any other way (its close button, Escape, the backdrop) takes its entry off again, so Back
 * then goes where the shopper expects. An entry left behind when a link inside an overlay opened
 * another page is stepped over when Back reaches it.
 */

const KEY = "__overlay";

type Overlay = { depth: number; close: () => void };

const open: Overlay[] = [];
let listening = false;

function entryDepth(state: unknown): number {
  const depth = state && typeof state === "object" ? (state as Record<string, unknown>)[KEY] : undefined;
  return typeof depth === "number" ? depth : 0;
}

function onPopState(event: PopStateEvent) {
  const depth = entryDepth(event.state);
  // Back from an overlay's entry: close every overlay deeper than where the shopper landed.
  for (const overlay of [...open].reverse()) {
    if (overlay.depth > depth) overlay.close();
  }
  // An overlay entry with no overlay open any more (it was left behind by a link inside one):
  // step over it.
  if (depth > 0 && !open.some((overlay) => overlay.depth === depth)) window.history.back();
}

function listen() {
  if (listening || typeof window === "undefined") return;
  window.addEventListener("popstate", onPopState);
  listening = true;
}

/**
 * Registers an open overlay; returns its release, to call when it closes. `close` is called when
 * Back lands before the overlay's entry (the caller then unmounts it, which releases it).
 */
export function trackOverlayInHistory(close: () => void): () => void {
  listen();
  const depth = (open.at(-1)?.depth ?? entryDepth(window.history.state)) + 1;
  const overlay: Overlay = { depth, close };
  open.push(overlay);
  window.history.pushState({ ...(window.history.state ?? {}), [KEY]: depth }, "");
  return () => {
    const index = open.indexOf(overlay);
    if (index >= 0) open.splice(index, 1);
    // Closed on the page (not by Back): take its entry off so Back goes to the page before.
    if (entryDepth(window.history.state) === depth) window.history.back();
  };
}

/** Tests only. */
export function resetOverlayHistory() {
  open.length = 0;
}
