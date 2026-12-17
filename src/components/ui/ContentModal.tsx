"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { ModalDialog } from "./ModalDialog";

export type ContentModalSize = "sm" | "md" | "lg" | "xl" | "full";

const WIDTH: Record<ContentModalSize, string> = {
  sm: "min-[600px]:w-[min(420px,calc(100vw-48px))]",
  md: "min-[600px]:w-[min(560px,calc(100vw-48px))]",
  lg: "min-[600px]:w-[min(960px,calc(100vw-48px))]",
  xl: "min-[600px]:w-[min(1440px,calc(100vw-16px))]",
  full: "min-[600px]:w-screen",
};

/**
 * A panel of content over the page (offers, instalments, back-in-stock, gift choice, reviews,
 * search, a payment step …): one look for every brand from the shared brand tokens
 * (`--brand-surface`, `--brand-ink`, `--brand-line`, `--brand-panel-radius`,
 * `--brand-overlay-scrim`, `--brand-shadow-overlay`; root-tokens.css of each brand), on the site's
 * one modal behaviour (ModalDialog, UAE-G373: page behind inert, Tab kept inside, Escape and Back
 * close, focus returns). Owner 2026-12-12: "one component for these modals so design remains same".
 *
 * - Phones (under 600px): a sheet from the bottom; wider: a centred panel of `size`
 *   (`full` fills the screen at every width).
 * - `title` is shown (`hideTitle`: read by screen readers only); the close button is top-end.
 * - The body scrolls; a `footer` stays in view.
 * - `bare`: the content draws its own heading and padding (a brand kit's panel); the close button
 *   floats top-end.
 * - `dismissible={false}`: no close button, Escape, Back and the backdrop do nothing (a 3-D Secure
 *   challenge, a gift that must be chosen).
 */
export function ContentModal({
  open = true,
  onClose,
  title,
  hideTitle = false,
  label,
  size = "md",
  closeLabel,
  dismissible = true,
  initialFocus,
  footer,
  panelClassName = "",
  bodyClassName = "",
  bare = false,
  tall = false,
  flush = false,
  zIndexClass = "z-[1300]",
  children,
}: {
  open?: boolean;
  onClose: () => void;
  /** The visible heading; omit for a panel named by `label` only (search, a frame). */
  title?: ReactNode;
  hideTitle?: boolean;
  /** Accessible name when there is no title. */
  label?: string;
  size?: ContentModalSize;
  /** The close button's name in the page's language; required while dismissible. */
  closeLabel?: string;
  dismissible?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  footer?: ReactNode;
  /** The panel's own extras (an entrance animation); never its colours or size. */
  panelClassName?: string;
  bodyClassName?: string;
  /** The content draws its own heading and padding; the close button floats top-end. */
  bare?: boolean;
  /** A fixed tall panel (a bank's 3-D Secure page): up to 760px, never over 92% of the screen. */
  tall?: boolean;
  /** The body has no padding of its own (a frame that fills it). */
  flush?: boolean;
  zIndexClass?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const full = size === "full";
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      dismissible={dismissible}
      labelledBy={title ? titleId : undefined}
      label={title ? undefined : label}
      initialFocus={initialFocus ?? (dismissible ? "dialog" : undefined)}
      className={zIndexClass}
    >
      <div
        aria-hidden="true"
        data-content-modal-scrim
        className="absolute inset-0 bg-[var(--brand-overlay-scrim,color-mix(in_srgb,var(--brand-ink)_45%,transparent))]"
        onClick={dismissible ? onClose : undefined}
      />
      <section
        data-content-modal
        className={[
          "absolute flex flex-col overflow-hidden bg-[var(--brand-surface)] text-[var(--brand-ink)]",
          "shadow-[var(--brand-shadow-overlay,0_16px_48px_rgba(0,0,0,0.2))]",
          full
            ? "inset-0"
            : tall
              ? "inset-x-0 bottom-0 h-[92dvh] rounded-t-[var(--brand-panel-radius)] min-[600px]:inset-0 min-[600px]:m-auto min-[600px]:h-[min(760px,92dvh)] min-[600px]:rounded-[var(--brand-panel-radius)]"
              : "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[var(--brand-panel-radius)] min-[600px]:inset-0 min-[600px]:m-auto min-[600px]:h-fit min-[600px]:max-h-[calc(100dvh-48px)] min-[600px]:rounded-[var(--brand-panel-radius)]",
          WIDTH[size],
          panelClassName,
        ].join(" ")}
      >
        {!bare && (title || dismissible) ? (
          <header className="flex shrink-0 items-start justify-between gap-4 px-6 pt-5 pb-2">
            {title ? (
              <h2
                id={titleId}
                dir="auto"
                className={
                  hideTitle
                    ? "sr-only"
                    : "m-0 font-[family-name:var(--brand-font-heading,inherit)] text-title-lg leading-tight font-semibold"
                }
              >
                {title}
              </h2>
            ) : (
              <span />
            )}
            {dismissible ? (
              <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                data-content-modal-close
                className="-me-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--brand-ink)] hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            ) : null}
          </header>
        ) : null}
        {bare && title ? (
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : null}
        {bare && dismissible ? (
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            data-content-modal-close
            className="absolute end-3.5 top-3.5 z-[2] inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        ) : null}
        {/* Bare: a column, so content that scrolls its own part (a fixed header over a list) gets the
            body's height; anything else still scrolls the body. The quiet hairline bar, never the browser's. */}
        <div className={`sa-quiet-scroll min-h-0 flex-1 overflow-y-auto ${bare ? "flex flex-col" : ""} ${bare || flush ? "" : "px-6 pb-6"} ${bodyClassName}`}>{children}</div>
        {footer ? (
          <footer className="shrink-0 border-t border-[var(--brand-line)] px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))]">
            {footer}
          </footer>
        ) : null}
      </section>
    </ModalDialog>
  );
}
