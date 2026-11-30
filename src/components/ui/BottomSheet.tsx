"use client";

import { useEffect, useEffectEvent, useId, useRef, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * The site's sheet from the bottom of a phone screen (iOS style, as the filter drawer): a cream
 * panel with rounded top corners and a grab handle, a header with the title and a round close
 * button, and its own scrolling. Used by the dropdowns on phones; the filter drawer's look.
 *
 * Escape, the backdrop and the close button close it; the page behind does not scroll while open.
 * It does not move focus itself: the content (e.g. a listbox) takes focus, and the opener gets it
 * back when it closes.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  panelRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  panelRef?: Ref<HTMLDivElement>;
}) {
  const t = useShopCopy();
  const titleId = useId();
  const onEscape = useEffectEvent(onClose);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("overflow-hidden");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("overflow-hidden");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[1300]">
      <div
        className="absolute inset-0 bg-[rgba(20,10,6,0.45)] transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-x-0 bottom-0 flex max-h-[min(85vh,640px)] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-[var(--line)] bg-[var(--cream,#faf6ee)] shadow-[0_-16px_48px_rgba(10,6,3,0.28)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] starting:translate-y-full motion-reduce:transition-none"
      >
        {/* Grab handle: a downward swipe on it closes the sheet. */}
        <div
          className="flex shrink-0 justify-center pt-2 pb-1"
          aria-hidden="true"
          onTouchStart={(event) => {
            startY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(event) => {
            const from = startY.current;
            const to = event.changedTouches[0]?.clientY;
            startY.current = null;
            if (from != null && to != null && to - from > 40) onClose();
          }}
        >
          <span className="h-1.5 w-10 rounded-full bg-[rgba(36,31,27,0.22)]" />
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-5 pt-1 pb-[0.85rem]">
          <p id={titleId} className="m-0 font-[family-name:var(--font-display)] text-[1.15rem] font-medium">
            {title}
          </p>
          <button
            type="button"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[rgba(36,31,27,0.18)] bg-white p-0 text-[var(--ink,#241f1b)] shadow-[0_1px_2px_rgba(10,6,3,0.06)]"
            aria-label={t("ui.sheet.close")}
            onClick={onClose}
          >
            <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
