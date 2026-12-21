"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type TouchEvent,
} from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { ModalDialog } from "./ModalDialog";

/**
 * The site's sheet from the bottom of a phone screen (iOS style, as the filter drawer): a cream
 * panel with rounded top corners and a grab handle, a header with the title and a round close
 * button, and its own scrolling. Used by the dropdowns on phones; the filter drawer's look.
 *
 * On the site's modal dialog (UAE-G373): the page behind is inert and Tab stays in the sheet.
 * Escape, the backdrop and the close button close it; the page behind does not scroll while open.
 * Focus moves to its first control (a listbox inside may take it), and the opener gets it back
 * when it closes.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
  panelRef,
  bare = false,
}: {
  open: boolean;
  onClose: () => void;
  /** The sheet's heading; with `bare`, only its accessible name. */
  title: string;
  /**
   * Content that brings its own heading (an on-site campaign, QA-88): no title row and no grab
   * handle, only a light close button in its own row above the content (never over the content's
   * heading), and no side padding.
   */
  bare?: boolean;
  children: ReactNode;
  /** Kept in view under the scrolling content (an Apply button). */
  footer?: ReactNode;
  /** The panel element, for a titled sheet (a bare sheet keeps it to move focus to itself). */
  panelRef?: Ref<HTMLDivElement>;
}) {
  const t = useShopCopy();
  const titleId = useId();
  const startY = useRef<number | null>(null);
  const entered = useSheetEntered(open);
  // A bare sheet focuses its own panel when it opens; a titled one hands the panel to `panelRef`.
  const ownPanel = useRef<HTMLDivElement | null>(null);
  // A downward swipe closes the sheet: on the grab handle, or on a bare sheet's close row.
  const swipe = {
    onTouchStart: (event: TouchEvent<HTMLDivElement>) => {
      startY.current = event.touches[0]?.clientY ?? null;
    },
    onTouchEnd: (event: TouchEvent<HTMLDivElement>) => {
      const from = startY.current;
      const to = event.changedTouches[0]?.clientY;
      startY.current = null;
      if (from != null && to != null && to - from > 40) onClose();
    },
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy={bare ? undefined : titleId}
      label={bare ? title : undefined}
      // A bare sheet opens by itself (a campaign on page load): focus goes to the sheet, which
      // screen readers announce by name, not to the close button, so iOS does not ring a button
      // nobody touched. Tab reaches the close button first.
      initialFocus={bare ? ownPanel : undefined}
      className="z-[1300]"
    >
      <div
        className={`absolute inset-0 bg-[var(--brand-overlay-scrim)] transition-opacity duration-300 motion-reduce:transition-none ${entered ? "opacity-100" : "opacity-0"}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={bare ? ownPanel : panelRef}
        tabIndex={bare ? -1 : undefined}
        // Its own ink on its own surface (the brand's: cream on Swiss Arabian, paper on Sapil): the
        // sheet opens inside whatever control asked for it (the copper top bar's light text made the
        // "Ship to" sheet's title faint), so it inherits no colour.
        className={`absolute inset-x-0 bottom-0 flex max-h-[min(85vh,640px)] outline-none flex-col overflow-hidden rounded-t-[var(--brand-panel-radius)] border border-b-0 border-[var(--brand-line)] bg-[var(--brand-surface)] text-brand-ink shadow-[var(--brand-shadow-overlay)] transition-transform duration-[420ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:transition-none ${entered ? "translate-y-0" : "translate-y-full"}`}
      >
        {bare ? (
          // Its own row above the content, so the close never sits on the content's heading. No
          // grab handle: the close is the one visible way out (a swipe down on this row still
          // closes). A light × on a 44px touch target, not a bordered disc.
          <div
            className="flex shrink-0 justify-end px-2 pt-2"
            {...swipe}
            data-sheet-close-row
          >
            <button
              type="button"
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[var(--brand-ink)] transition-colors hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
              aria-label={t("ui.sheet.close")}
              onClick={onClose}
            >
              <svg
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        ) : (
          /* Grab handle: a downward swipe on it closes the sheet. */
          <div
            className="flex shrink-0 justify-center pt-2 pb-1"
            aria-hidden="true"
            {...swipe}
          >
            <span className="h-1.5 w-10 rounded-full bg-[color-mix(in_srgb,var(--brand-ink)_22%,transparent)]" />
          </div>
        )}
        {bare ? null : (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--brand-line)] px-5 pt-1 pb-[0.85rem]">
            <p
              id={titleId}
              dir="auto"
              className="m-0 font-[family-name:var(--brand-font-heading,var(--font-display))] text-title-sm font-medium"
            >
              {title}
            </p>
            <button
              type="button"
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-[var(--brand-line)] bg-[var(--brand-surface)] p-0 text-[var(--brand-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
              aria-label={t("ui.sheet.close")}
              onClick={onClose}
            >
              <svg
                viewBox="0 0 20 20"
                className="size-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        )}
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bare ? "" : "px-3 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"}`}
        >
          {children}
        </div>
        {footer ? <div className="shrink-0">{footer}</div> : null}
      </div>
    </ModalDialog>
  );
}

/**
 * True once an open sheet has been painted where it starts (below the screen): only then does it
 * slide up. Started as it mounted, the slide ran while the page was still busy opening it (focus,
 * scroll lock, its content), so the first frame drawn was already halfway up and the next one at
 * the top: a jump, not a slide (owner, 2026-12-21: "why bottom sheets have jerky movement?").
 */
export function useSheetEntered(open: boolean): boolean {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!open) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      setEntered(false);
    };
  }, [open]);
  return entered;
}
