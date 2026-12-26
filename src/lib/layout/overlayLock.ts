import { useEffect } from "react";

/**
 * The page's one lock for anything that covers it: sheets, drawers, phone menus and modal
 * dialogs (UAE-G715). While at least one is open the page behind does not scroll, and the root
 * element carries `data-overlay-open`, which hides the floating buttons (the shopping assistant
 * launcher) so they never sit on the overlay's own buttons ("Apply filters" opened the chat).
 *
 * Counted, so two overlays open at once (a dialog over the filter sheet) unlock only when the
 * last one closes. Every overlay locks through here; none sets `overflow` by itself.
 *
 * Only the root element is locked: with the body locked as well the body became a scroll box of its
 * own, and every sticky bar (Filters on a collection page) jumped off the screen while a sheet was
 * open (owner, 2026-12-26).
 *
 * `overflow: hidden` does not stop a finger on an iPhone: Safari still moved the page under the bag
 * panel, folded its address bar and showed the page below the panel (owner, 2026-12-26). So a swipe
 * that nothing in the overlay can scroll is stopped too (`stopPageSwipe`).
 */
export const OVERLAY_OPEN_ATTRIBUTE = "data-overlay-open";

let openCount = 0;
let savedOverflow = "";

let touchStart: { x: number; y: number } | null = null;

function noteTouchStart(event: TouchEvent): void {
  const touch = event.touches[0];
  touchStart = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
}

/** Whether something between the finger and the page takes a swipe up or down (`down`: towards its end). */
function overlayTakesSwipe(target: EventTarget | null, down: boolean): boolean {
  let element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  for (; element && element !== document.body && element !== document.documentElement; element = element.parentElement) {
    if (element.scrollHeight <= element.clientHeight) continue;
    const style = getComputedStyle(element);
    if (!/^(auto|scroll)$/.test(style.overflowY)) continue;
    // A list that keeps its own overscroll never passes the swipe on: it may bounce at its ends.
    if (/^(contain|none)$/.test(style.overscrollBehaviorY)) return true;
    const room = down ? element.scrollHeight - element.clientHeight - element.scrollTop : element.scrollTop;
    if (room >= 1) return true;
  }
  return false;
}

/** Stops a one-finger swipe up or down that would move the page behind. Pinching and sideways stay. */
function stopPageSwipe(event: TouchEvent): void {
  const touch = event.touches[0];
  if (!touchStart || !touch || event.touches.length !== 1 || !event.cancelable) return;
  const across = touch.clientX - touchStart.x;
  const along = touch.clientY - touchStart.y;
  if (Math.abs(across) > Math.abs(along)) return;
  if (!overlayTakesSwipe(event.target, along < 0)) event.preventDefault();
}

export function lockPageForOverlay(): () => void {
  if (typeof document === "undefined") return () => {};
  const html = document.documentElement;
  if (openCount === 0) {
    savedOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    html.setAttribute(OVERLAY_OPEN_ATTRIBUTE, "");
    document.addEventListener("touchstart", noteTouchStart, { passive: true });
    document.addEventListener("touchmove", stopPageSwipe, { passive: false });
  }
  openCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openCount = Math.max(0, openCount - 1);
    if (openCount > 0) return;
    html.style.overflow = savedOverflow;
    html.removeAttribute(OVERLAY_OPEN_ATTRIBUTE);
    document.removeEventListener("touchstart", noteTouchStart);
    document.removeEventListener("touchmove", stopPageSwipe);
    touchStart = null;
  };
}

/** Locks the page while `open` is true (see `lockPageForOverlay`). */
export function useOverlayLock(open: boolean): void {
  useEffect(() => (open ? lockPageForOverlay() : undefined), [open]);
}
