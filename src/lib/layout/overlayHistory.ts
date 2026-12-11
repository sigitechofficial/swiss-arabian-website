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
/**
 * An overlay closed on the page whose entry is about to come off. The removal waits a moment: an
 * overlay that opens again at once in the same place (React mounting a component twice in
 * development, a drawer that mounts already open, a quick reopen) keeps the entry instead. Taking it
 * off at once used to send a real Back that closed the overlay that had just reopened.
 */
let pendingRelease: { depth: number; timer: ReturnType<typeof setTimeout> } | null = null;

/**
 * Set when the shopper follows a link inside an open overlay (the bag's Checkout, a menu link).
 * The overlay closes in the same click, but the router changes the address only once the next
 * page has loaded: taking the overlay's entry off with a real Back then cancelled the navigation
 * (live on Azure dev, 2026-12-11: Checkout in the bag closed the bag and stayed on the page). So
 * the entry is left in place; Back steps over it later (see onPopState).
 */
let leavingByLink: ReturnType<typeof setTimeout> | null = null;
const LEAVING_BY_LINK_MS = 10_000;

function flushPendingRelease() {
  if (!pendingRelease) return;
  clearTimeout(pendingRelease.timer);
  const { depth } = pendingRelease;
  pendingRelease = null;
  if (leavingByLink) return;
  if (entryDepth(window.history.state) === depth) window.history.back();
}

/** A plain click on a link inside an open overlay that leads to another address on this site. */
function onClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target instanceof Element ? event.target : null;
  const link = target?.closest<HTMLAnchorElement>("a[href]");
  if (!link || !link.closest("dialog[open]")) return;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  const to = new URL(link.href, window.location.href);
  const here = window.location;
  if (to.origin !== here.origin) return;
  if (to.pathname === here.pathname && to.search === here.search) return;
  if (leavingByLink) clearTimeout(leavingByLink);
  leavingByLink = setTimeout(() => {
    leavingByLink = null;
  }, LEAVING_BY_LINK_MS);
}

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
  // Bubble phase on window: runs after the page's own handlers, so a link they blocked
  // (preventDefault) does not count.
  window.addEventListener("click", onClick);
  listening = true;
}

/**
 * Registers an open overlay; returns its release, to call when it closes. `close` is called when
 * Back lands before the overlay's entry (the caller then unmounts it, which releases it).
 */
export function trackOverlayInHistory(close: () => void): () => void {
  listen();
  const base = open.at(-1)?.depth ?? (pendingRelease ? pendingRelease.depth - 1 : entryDepth(window.history.state));
  const depth = base + 1;
  if (pendingRelease && pendingRelease.depth === depth) {
    // Opened again where one just closed: its entry is still there; keep it.
    clearTimeout(pendingRelease.timer);
    pendingRelease = null;
  } else {
    flushPendingRelease();
    window.history.pushState({ ...(window.history.state ?? {}), [KEY]: depth }, "");
  }
  const overlay: Overlay = { depth, close };
  open.push(overlay);
  return () => {
    const index = open.indexOf(overlay);
    if (index >= 0) open.splice(index, 1);
    // Closed on the page (not by Back): its entry comes off so Back goes to the page before,
    // unless an overlay opens again at once (see pendingRelease).
    if (entryDepth(window.history.state) !== depth) return;
    flushPendingRelease();
    pendingRelease = { depth, timer: setTimeout(flushPendingRelease, 0) };
  };
}

/** Tests only. */
export function resetOverlayHistory() {
  open.length = 0;
  if (pendingRelease) clearTimeout(pendingRelease.timer);
  pendingRelease = null;
  if (leavingByLink) clearTimeout(leavingByLink);
  leavingByLink = null;
}
