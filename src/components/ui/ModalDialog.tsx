"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";
import { lockPageForOverlay } from "@/lib/layout/overlayLock";
import { focusInOverlay } from "@/lib/layout/overlayFocus";
import { trackOverlayInHistory } from "@/lib/layout/overlayHistory";

/**
 * The site's one modal dialog (UAE-G373), on the browser's own `<dialog>.showModal()`:
 * - the page behind is inert (no Tab, click or screen-reader reading outside the dialog);
 * - Tab stays inside it; Escape asks to close (`onClose`), unless `dismissible` is false;
 * - focus moves in when it opens (`initialFocus`, else its first control, else the dialog) and
 *   goes back to what had it when it closes;
 * - the page behind does not scroll while it is open;
 * - Back (browser or phone) closes it instead of leaving the page, when it can be dismissed
 *   (UAE-G849, `src/lib/layout/overlayHistory.ts`).
 *
 * It fills the screen and is transparent: the caller draws its own backdrop and panel inside it,
 * so each sheet, drawer and modal keeps its look. Rendered only while `open`.
 *
 * It clips and never scrolls (`overflow-clip`; `hidden` can still be scrolled by the browser), so a
 * sheet that waits below the screen slides to its place and stays there (`overlayFocus.ts`).
 *
 * It always takes clicks itself (`pointer-events-auto`). The top layer shows it above the page,
 * but it still inherits CSS from where it is mounted: opened from a product card's button slot
 * (`cardAddSlot`, `pointer-events-none` so only the button reacts), the back-in-stock modal took
 * no clicks at all, so its email field and close button were dead (owner, 2026-12-21).
 */
export function ModalDialog({
  open,
  onClose,
  label,
  labelledBy,
  describedBy,
  initialFocus,
  dismissible = true,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Accessible name, when no visible title names the dialog. */
  label?: string;
  /** Id of the visible title that names the dialog. */
  labelledBy?: string;
  describedBy?: string;
  /**
   * What gets focus when it opens; default: the first control inside. `"dialog"`: the dialog itself,
   * for one that can open on its own: focusing its close button drew a ring round it (owner,
   * 2026-12-17). It is still announced by its name, and the first Tab reaches the close button.
   */
  initialFocus?: RefObject<HTMLElement | null> | "dialog";
  /** False: Escape does not close it (a step the shopper must finish or cancel with a button). */
  dismissible?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const requestClose = useEffectEvent(() => {
    if (dismissible) onClose();
  });
  const focusTarget = useEffectEvent((dialog: HTMLElement) => (initialFocus === "dialog" ? dialog : (initialFocus?.current ?? null)));
  // A dialog that can be dismissed is closed by Back too (read when it opens).
  const trackBack = useEffectEvent(() => (dismissible ? trackOverlayInHistory(() => requestClose()) : null));

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    const unlock = lockPageForOverlay();
    const releaseHistory = trackBack();
    const target =
      focusTarget(dialog) ??
      dialog.querySelector<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
      ) ??
      dialog;
    focusInOverlay(target);
    const onCancel = (event: Event) => {
      // Escape: the caller decides (it unmounts the dialog by setting `open` to false).
      event.preventDefault();
      requestClose();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      if (dialog.open) dialog.close();
      releaseHistory?.();
      unlock();
      focusInOverlay(previous);
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      tabIndex={-1}
      className={`pointer-events-auto fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-clip border-0 bg-transparent p-0 text-inherit outline-none backdrop:bg-transparent ${className}`}
    >
      {children}
    </dialog>
  );
}
