/**
 * Back closes the open sheet or dialog instead of leaving the page (UAE-G849).
 *
 * Opening an overlay adds a history entry for the same address (the current entry's state plus
 * `__overlay: <depth>`), so the browser's or phone's Back takes the shopper to the entry before it:
 * the overlay sees that and closes. Overlays nest (a Select's sheet inside the filters sheet): each
 * has a depth, and Back closes only the overlays deeper than the entry it lands on.
 *
 * Closing an overlay any other way (its close button, Escape, the backdrop, a link or button in it)
 * never moves in the history. Its entry is only marked closed (`__overlayClosed`), and closed
 * entries (or ones a link left behind) are stepped over when the shopper's own Back reaches them. Taking the entry
 * off at once with history.back() raced every navigation started in the same click (the bag's
 * Checkout link, the market confirmation's window.location.assign, the language switch in the
 * phone menu): the Back won and the shopper stayed where they were (live on Azure dev, 2026-12-11).
 * An overlay that opens again on its own closed entry (React mounting twice, a quick reopen) takes
 * that entry back instead of adding one.
 */

const KEY = "__overlay";
const CLOSED = "__overlayClosed";

type Overlay = { depth: number; close: () => void };
type EntryState = Record<string, unknown>;

const open: Overlay[] = [];
let listening = false;
/** The closed overlay entry the shopper is on (that address and depth), until they move. */
let closedHere: { href: string; depth: number } | null = null;
/** A step over a closed entry is under way: the entry it lands on is where the shopper meant to go. */
let steppingOver = false;

function currentState(): EntryState {
  const state: unknown = window.history.state;
  return state && typeof state === "object" ? { ...(state as EntryState) } : {};
}

function entryDepth(state: unknown): number {
  const depth = state && typeof state === "object" ? (state as EntryState)[KEY] : undefined;
  return typeof depth === "number" ? depth : 0;
}

function isClosedEntry(state: unknown): boolean {
  return Boolean(state && typeof state === "object" && (state as EntryState)[CLOSED]);
}

function withoutClosed(state: EntryState): EntryState {
  const copy = { ...state };
  delete copy[CLOSED];
  return copy;
}

function stepOver() {
  steppingOver = true;
  window.history.back();
}

function onPopState(event: PopStateEvent) {
  const depth = entryDepth(event.state);
  // Back from an overlay's entry: close every overlay deeper than where the shopper landed.
  for (const overlay of [...open].reverse()) {
    if (overlay.depth > depth) overlay.close();
  }
  if (steppingOver) {
    // Landed where the step over a closed entry was going: stop here.
    steppingOver = false;
    closedHere = null;
    return;
  }
  // An overlay entry with no overlay open on it (closed on the page, or left behind by a link
  // inside one): step over it.
  if (depth > 0 && !open.some((overlay) => overlay.depth === depth)) {
    closedHere = null;
    stepOver();
    return;
  }
  // Back from a closed overlay entry to the page's own entry: that Back was meant for the page
  // before, so go on there.
  const left = closedHere;
  closedHere = null;
  if (left && open.length === 0 && depth < left.depth && left.href === window.location.href) stepOver();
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
  const state = currentState();
  const top = open.at(-1)?.depth;
  const here = entryDepth(state);
  let depth: number;
  if (here > 0 && isClosedEntry(state) && (top === undefined || here === top + 1)) {
    // Opened again on its own closed entry: take it back.
    depth = here;
    window.history.replaceState(withoutClosed(state), "");
  } else {
    depth = (top ?? here) + 1;
    window.history.pushState({ ...withoutClosed(state), [KEY]: depth }, "");
  }
  closedHere = null;
  const overlay: Overlay = { depth, close };
  open.push(overlay);
  return () => {
    const index = open.indexOf(overlay);
    if (index >= 0) open.splice(index, 1);
    // Closed on the page (the browser is still on its entry): mark the entry closed. No
    // history.back() here: it would cancel a navigation started in the same click.
    const now = currentState();
    if (entryDepth(now) !== depth || isClosedEntry(now)) return;
    window.history.replaceState({ ...now, [CLOSED]: true }, "");
    closedHere = { href: window.location.href, depth };
  };
}

/** Tests only. */
export function resetOverlayHistory() {
  open.length = 0;
  closedHere = null;
  steppingOver = false;
}
