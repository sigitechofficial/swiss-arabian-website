import { useEffect } from "react";

/**
 * The page's one lock for anything that covers it: sheets, drawers, phone menus and modal
 * dialogs (UAE-G715). While at least one is open the page behind does not scroll, and the root
 * element carries `data-overlay-open`, which hides the floating buttons (the shopping assistant
 * launcher) so they never sit on the overlay's own buttons ("Apply filters" opened the chat).
 *
 * Counted, so two overlays open at once (a dialog over the filter sheet) unlock only when the
 * last one closes. Every overlay locks through here; none sets `overflow` by itself.
 */
export const OVERLAY_OPEN_ATTRIBUTE = "data-overlay-open";

let openCount = 0;
let saved: { html: string; body: string } | null = null;

export function lockPageForOverlay(): () => void {
  if (typeof document === "undefined") return () => {};
  const html = document.documentElement;
  const { body } = document;
  if (openCount === 0) {
    saved = { html: html.style.overflow, body: body.style.overflow };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.setAttribute(OVERLAY_OPEN_ATTRIBUTE, "");
  }
  openCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openCount = Math.max(0, openCount - 1);
    if (openCount > 0) return;
    html.style.overflow = saved?.html ?? "";
    body.style.overflow = saved?.body ?? "";
    html.removeAttribute(OVERLAY_OPEN_ATTRIBUTE);
    saved = null;
  };
}

/** Locks the page while `open` is true (see `lockPageForOverlay`). */
export function useOverlayLock(open: boolean): void {
  useEffect(() => (open ? lockPageForOverlay() : undefined), [open]);
}
