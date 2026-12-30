"use client";

import { ContentModal, type ContentModalSize } from "@/components/ui/ContentModal";

import { useEffect, useEffectEvent, useId, useRef, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import { CloseIcon, cx } from "./shared";
import { IconButton } from "./IconButton";
import { useOverlayLock } from "@/lib/layout/overlayLock";
import { trackOverlayInHistory } from "@/lib/layout/overlayHistory";

/* ——— focus helpers ——— */
function useReturnFocus(open: boolean) {
  const prev = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      prev.current = document.activeElement as HTMLElement | null;
      return;
    }
    prev.current?.focus?.();
    prev.current = null;
  }, [open]);
}

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  /** heading, e.g. "Your bag" */
  title: ReactNode;
  /**
   * Item count chip after the title (`.bag-n`), with the heading's whole name as a screen reader
   * reads it ("Your bag, 3 items", one translated message). The chip itself is not read: a span's
   * aria-label is ignored, so the heading used to read "Your bag3" (QA-92).
   */
  count?: { value: number; label: string };
  /** translated name of the close button, e.g. "Close bag" */
  closeLabel: string;
  /** free-delivery card row (`.ship`), e.g. <FreeDeliveryCard /> */
  ship?: ReactNode;
  /** totals and checkout (`.d-foot`) */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * v9 bag `.drawer` + `.scrim`: slides in from the right. A modal dialog: focus moves to the
 * close button, Escape and the scrim close it, focus returns to the opener, and it is inert
 * while closed.
 */
/**
 * A panel that slides in and out on a native modal `<dialog>` (UAE-G373): while open the page
 * behind is inert and Tab stays in the panel; Escape asks to close. The dialog stays mounted so the
 * panel can slide out: it closes once the slide has finished (at once without motion), and stays
 * open if reopened meanwhile. `focusOnOpen` gets focus when it opens. Back closes it (the site's
 * shared overlay history). It stays its own dialog rather than the shared SideSheet because the bag
 * keeps its scroll position and stays open across adds, which a sheet mounted only while open loses.
 */
export function useSlidingModal(
  open: boolean,
  onClose: () => void,
  focusOnOpen: RefObject<HTMLElement | null>,
) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const focusTarget = useEffectEvent(() => focusOnOpen.current);
  const requestClose = useEffectEvent(() => onClose());
  useOverlayLock(open);
  // Back (browser or phone) closes it, like every overlay on the site (UAE-G849, owner 2026-12-12).
  useEffect(() => {
    if (!open) return;
    return trackOverlayInHistory(() => requestClose());
  }, [open]);
  useEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      focusTarget()?.focus();
      return;
    }
    if (!dialog.open) return;
    const slides = Number.parseFloat(getComputedStyle(panel).transitionDuration || "0") > 0;
    if (!slides) {
      dialog.close();
      return;
    }
    const finish = (event: TransitionEvent) => {
      // Reopened before the slide ended: stay open.
      if (event.target === panel && dialog.open && dialog.dataset.open === undefined) dialog.close();
    };
    panel.addEventListener("transitionend", finish);
    return () => panel.removeEventListener("transitionend", finish);
  }, [open]);
  return {
    panelRef,
    dialogProps: {
      ref: dialogRef,
      "data-open": open ? "" : undefined,
      onCancel: (event: SyntheticEvent<HTMLDialogElement>) => {
        event.preventDefault();
        onClose();
      },
      className:
        "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent",
    },
  };
}

/**
 * The side drawer on a native modal `<dialog>` (UAE-G373): while open the page behind is inert and
 * Tab stays in the drawer; Escape closes it. It stays mounted so it can slide out: the dialog
 * closes once the slide has finished (at once without motion).
 */
export function Drawer({ open, onClose, title, count, closeLabel, ship, footer, children }: DrawerProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  useReturnFocus(open);
  const { dialogProps, panelRef } = useSlidingModal(open, onClose, closeRef);

  return (
    // With a count the dialog is named directly ("Your bag, 2 items"): a name taken through the heading
    // read "Your bag2" in some screen readers (tester 2026-12-13).
    <dialog
      {...dialogProps}
      aria-labelledby={count?.value ? undefined : titleId}
      aria-label={count?.value ? count.label : undefined}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cx(
          "fixed inset-0 bg-[var(--brand-overlay-scrim)] [transition:opacity_.25s] z-[60]",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
      />
      <aside
        ref={panelRef}
        inert={!open}
        className={cx(
          "fixed top-0 end-0 bottom-0 w-[min(440px,100%)] bg-sapil-paper z-[61] [transition:transform_.35s_var(--sapil-ease)] flex flex-col shadow-sapil-lg",
          open ? "[transform:none]" : "[transform:translateX(100%)] rtl:[transform:translateX(-100%)]",
        )}
      >
        <div className="flex justify-between items-center py-[20px] px-[24px] border-b border-transparent bg-[linear-gradient(120deg,var(--sapil-p-pink),var(--sapil-p-peach)_55%,var(--sapil-p-butter))]">
          {/* The drawer is in every page (closed): a heading for screen readers, not an h2 tag (SEO audit p12). */}
          <div id={titleId} role="heading" aria-level={2} aria-label={count?.value ? count.label : undefined} className="sapil-h text-[22px]">
            {title}
            {count?.value ? (
              <span
                aria-hidden="true"
                className="inline-grid place-items-center min-w-[28px] h-[28px] px-[9px] ms-[6px] rounded-full bg-sapil-white font-sapil-sans text-[13px] font-[500] text-sapil-ink align-middle shadow-[0_1px_3px_rgba(60,45,30,.1)]"
              >
                {count.value}
              </span>
            ) : null}
          </div>
          <IconButton ref={closeRef} label={closeLabel} onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        {ship && <div className="py-[14px] px-[24px] text-[14px] text-sapil-ink-2 border-b border-sapil-line">{ship}</div>}
        <div className="flex-1 overflow-y-auto py-[8px] px-[24px]">{children}</div>
        {footer && <div className="pt-[12px] px-[24px] pb-[14px] border-t border-sapil-line bg-sapil-card">{footer}</div>}
      </aside>
    </dialog>
  );
}

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** accessible name (v9 uses aria-label="Details") */
  label: string;
  /** 1440px sheet (search) instead of 960px */
  wide?: boolean;
  /** Another width of the site's content modal (a window that fits its content). */
  size?: ContentModalSize;
  closeLabel: string;
  children: ReactNode;
  className?: string;
};

/**
 * v9 dialog on the site's one content modal (owner 2026-12-12: one overlay system): the same
 * behaviour as every brand (page behind inert, Escape and Back close, focus returns) and Sapil's look
 * from its brand tokens (paper, 24px corners). Pops in; close button top-end; the content draws its
 * own heading and padding.
 */
export function Dialog({ open, onClose, label, wide, size, closeLabel, children, className }: DialogProps) {
  return (
    <ContentModal
      open={open}
      onClose={onClose}
      label={label}
      size={size ?? (wide ? "xl" : "lg")}
      closeLabel={closeLabel}
      bare
      panelClassName={cx("motion-safe:animate-sapil-pop", className)}
    >
      {children}
    </ContentModal>
  );
}

export type ToastProps = {
  open: boolean;
  message: ReactNode;
  /** e.g. { label: "View bag", onClick } (`.toast-act`) */
  action?: { label: string; onClick: () => void };
  /** "error": the sale-red pill (a failed action). */
  tone?: "success" | "error" | "info" | "warning";
  /** The live region; none when a line on the page already says it. */
  role?: "status" | "alert";
};

/**
 * v9 `.toast` ink pill, shown at the top centre under the header (moved from the
 * bottom so it never covers the sticky buy bar or the bag button). Long messages
 * wrap. Always mounted so the status region is announced.
 */
export function Toast({ open, message, action, tone = "info", role = "status" }: ToastProps) {
  return (
    <div
      role={role}
      className={cx(
        "fixed left-1/2 top-[80px] w-max max-w-[calc(100vw-32px)] text-center text-sapil-white py-[12px] px-[20px] rounded-[24px] text-[14px] font-[500] z-[80] [transition:all_.3s_var(--sapil-ease)] pointer-events-none",
        tone === "error" ? "bg-sapil-sale" : "bg-sapil-ink",
        open ? "opacity-100 [transform:translate(-50%,0)]" : "opacity-0 [transform:translate(-50%,-24px)]",
      )}
    >
      {open && message}
      {open && action && (
        <button
          type="button"
          onClick={action.onClick}
          className="ms-[12px] font-[500] text-sapil-white underline underline-offset-[3px] pointer-events-auto"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/* ——— bag drawer contents ——— */

export type FreeDeliveryCardProps = {
  /** 0–100 */
  percent: number;
  /** threshold reached: green card with a tick */
  unlocked?: boolean;
  title: ReactNode;
  detail?: ReactNode;
  /** badge text, in the page's language ("Free" when unlocked); default "{percent}%" */
  badge?: ReactNode;
  icon?: ReactNode;
  /** translated accessible name of the bar; default "Progress to free delivery" */
  progressLabel: string;
};

const TRUCK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 6.5h11v9.5h-11zM13.5 9.5h4l3 3.2v3.3h-7" />
    <circle cx="6.5" cy="17.5" r="1.8" />
    <circle cx="16.5" cy="17.5" r="1.8" />
  </svg>
);
const TICK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** v9 `.ship-card`: progress to free delivery (blue), green once unlocked. */
export function FreeDeliveryCard({ percent, unlocked, title, detail, badge, icon, progressLabel }: FreeDeliveryCardProps) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      className={cx(
        "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-y-[4px] gap-x-[12px] pt-[12px] px-[14px] pb-[14px] rounded-[14px] [transition:background_.4s_var(--sapil-ease)]",
        unlocked
          ? "bg-[linear-gradient(120deg,var(--sapil-ok-soft),var(--sapil-p-mint))]"
          : "bg-[linear-gradient(120deg,var(--sapil-p-sky),var(--sapil-p-lilac))]",
      )}
    >
      <span
        className={cx(
          "w-[36px] h-[36px] rounded-full grid place-items-center shadow-[0_2px_8px_-2px_rgba(0,0,0,.25)] [&_svg]:w-[19px] [&_svg]:h-[19px]",
          unlocked ? "bg-sapil-ok text-sapil-white animate-[sapil-bump_.5s_var(--sapil-ease)]" : "bg-sapil-white text-sapil-accent",
        )}
      >
        {icon ?? (unlocked ? TICK : TRUCK)}
      </span>
      <span className="leading-[1.35]">
        <b className="block text-[14px] font-[500] text-sapil-ink">{title}</b>
        {detail && <small className="block text-[12px] text-sapil-ink-2">{detail}</small>}
      </span>
      <span
        className={cx(
          "self-start py-[3px] px-[9px] rounded-full text-[12px] font-[500] tabular-nums",
          unlocked ? "bg-sapil-ok text-sapil-white" : "bg-sapil-white text-sapil-accent",
        )}
      >
        {badge ?? `${p}%`}
      </span>
      <span
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={p}
        className="col-span-full relative h-[6px] mt-[8px] rounded-[3px] bg-[rgba(255,255,255,.75)] overflow-hidden"
      >
        <span
          style={{ width: `${p}%` }}
          className={cx(
            "absolute inset-y-0 start-0 rounded-[inherit] [transition:width_.6s_var(--sapil-ease)] overflow-hidden after:content-[''] after:absolute after:inset-0 after:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent)] after:[transform:translateX(-100%)] after:animate-sapil-ship-shine",
            unlocked
              ? "bg-[linear-gradient(90deg,var(--sapil-ok),var(--sapil-ok-2))]"
              : "bg-[linear-gradient(90deg,var(--sapil-accent),var(--sapil-accent-2))]",
          )}
        />
      </span>
    </div>
  );
}

/** v9 `.d-foot .sum` rows: Subtotal / Delivery / Total. */
export function SummaryRow({
  label,
  value,
  variant = "default",
}: {
  label: ReactNode;
  value: ReactNode;
  variant?: "default" | "save" | "total";
}) {
  return (
    <div
      className={cx(
        "flex justify-between gap-[12px] text-[14px] leading-[1.4] mb-[3px]",
        variant === "default" && "text-sapil-ink-2",
        variant === "save" && "text-sapil-sale",
        // A total with no rows above it draws no divider line (nothing to separate it from).
        variant === "total" && "!text-[15px] !leading-[1.3] text-sapil-ink font-[500] mt-[8px] !mb-[10px] pt-[8px] border-t border-sapil-line first:mt-0 first:pt-0 first:border-t-0",
      )}
    >
      {/* The label wraps, the amount keeps its line: nothing widens the drawer at 320px. */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
      <span className="shrink-0 whitespace-nowrap text-end tabular-nums font-[500]">{value}</span>
    </div>
  );
}
