"use client";

import {
  useId,
  useRef,
  type ReactNode,
  type RefObject,
  type TouchEvent,
} from "react";
import { useSheetEntered } from "./BottomSheet";
import { ModalDialog } from "./ModalDialog";

export type ContentModalSize = "sm" | "md" | "ml" | "lg" | "xl" | "full";

const WIDTH: Record<ContentModalSize, string> = {
  sm: "min-[600px]:w-[min(420px,calc(100vw-48px))]",
  md: "min-[600px]:w-[min(560px,calc(100vw-48px))]",
  ml: "min-[600px]:w-[min(760px,calc(100vw-48px))]",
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
 * - Phones (under 600px): an iOS-style sheet from the bottom, the filter sheet's look (`BottomSheet`,
 *   owner 2026-12-21:
 *   "why aren't we having iOS style bottom sheets with a separate header?"): a grab handle a
 *   downward swipe closes it on, and the close button in that top row, never over the content.
 *   Wider: a centred panel of `size` (`full` fills the screen at every width).
 * - `title` is shown (`hideTitle`: read by screen readers only); the close button is top-end.
 * - The body scrolls; a `footer` stays in view.
 * - `bare`: the content draws its own heading and padding (a brand kit's panel); the close button
 *   floats top-end (on phones it sits in the sheet's top row). A bare body is a column, so the
 *   content can keep its heading fixed and scroll only its list.
 * - `dismissible={false}`: no close button, Escape, Back and the backdrop do nothing (a 3-D Secure
 *   challenge, a gift that must be chosen).
 */
export function ContentModal({
  open = true,
  onClose,
  title,
  eyebrow,
  subtitle,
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
  /** A short label above the title ("Free gift"), in the header. */
  eyebrow?: ReactNode;
  /** A line under the title, in the header: it stays in view while the body scrolls. */
  subtitle?: ReactNode;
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
  // Phones: the sheet slides up once it has been painted below the screen (BottomSheet's slide).
  const entered = useSheetEntered(open);
  // A downward swipe on the phone sheet's top row closes it (as BottomSheet).
  const startY = useRef<number | null>(null);
  const swipe = dismissible
    ? {
        onTouchStart: (event: TouchEvent<HTMLDivElement>) => {
          startY.current = event.touches[0]?.clientY ?? null;
        },
        onTouchEnd: (event: TouchEvent<HTMLDivElement>) => {
          const from = startY.current;
          const to = event.changedTouches[0]?.clientY;
          startY.current = null;
          if (from != null && to != null && to - from > 40) onClose();
        },
      }
    : {};
  const closeIcon = (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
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
          full
            ? ""
            : `max-[599px]:transition-transform max-[599px]:duration-[420ms] max-[599px]:ease-[cubic-bezier(0.32,0.72,0,1)] max-[599px]:will-change-transform motion-reduce:transition-none ${entered ? "" : "max-[599px]:translate-y-full"}`,
          WIDTH[size],
          panelClassName,
        ].join(" ")}
      >
        {full ? null : (
          // Phones: the sheet's top row, a grab handle (and a bare panel's close button at its end).
          <div
            data-content-modal-grab
            className={`grid shrink-0 grid-cols-[44px_1fr_44px] items-center px-2 pt-2 min-[600px]:hidden ${bare ? "" : "pb-1"}`}
            {...swipe}
          >
            <span />
            <span
              aria-hidden="true"
              className="mx-auto h-1.5 w-10 rounded-full bg-[color-mix(in_srgb,var(--brand-ink)_22%,transparent)]"
            />
            {bare && dismissible ? (
              <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                data-content-modal-close
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--brand-ink)] hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
              >
                {closeIcon}
              </button>
            ) : (
              <span />
            )}
          </div>
        )}
        {!bare && (title || dismissible) ? (
          <header
            className={[
              "flex shrink-0 items-start justify-between gap-4 px-6 pt-5",
              // A header with more than its title is its own band on every screen.
              eyebrow || subtitle
                ? "border-b border-[var(--brand-line)] pb-4"
                : "pb-2",
              // Phones: the sheet's header under the grab handle, a hairline below it.
              full
                ? ""
                : `max-[599px]:items-center max-[599px]:border-b max-[599px]:border-[var(--brand-line)] max-[599px]:px-5 max-[599px]:pt-1 max-[599px]:pb-[0.85rem]`,
            ].join(" ")}
          >
            {title && (eyebrow || subtitle) && !hideTitle ? (
              <div className="min-w-0">
                {eyebrow ? (
                  <p className="m-0 mb-1 text-caption font-bold tracking-[0.16em] text-[var(--brand-accent)] uppercase max-[599px]:hidden">
                    {eyebrow}
                  </p>
                ) : null}
                <h2
                  id={titleId}
                  dir="auto"
                  className="m-0 font-[family-name:var(--brand-font-heading,inherit)] text-title-lg leading-tight font-semibold max-[599px]:text-title-sm max-[599px]:font-medium"
                >
                  {title}
                </h2>
                {subtitle ? (
                  // Phones: the header is the title and the close only (the filter sheet's); the line
                  // opens the body instead.
                  <p className="m-0 mt-1.5 text-body-sm text-[color-mix(in_srgb,var(--brand-ink)_72%,transparent)] max-[599px]:hidden">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            ) : title ? (
              <h2
                id={titleId}
                dir="auto"
                className={
                  hideTitle
                    ? "sr-only"
                    : "m-0 font-[family-name:var(--brand-font-heading,inherit)] text-title-lg leading-tight font-semibold max-[599px]:text-title-sm max-[599px]:font-medium"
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
                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-solid border-[var(--brand-line)] bg-[var(--brand-surface)] text-[var(--brand-ink)] hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
              >
                {closeIcon}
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
            className={`${full ? "" : "max-[599px]:hidden"} absolute end-3.5 top-3.5 z-[2] inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]`}
          >
            {closeIcon}
          </button>
        ) : null}
        {/* Bare: a column, so content that scrolls its own part (a fixed header over a list) gets the
            body's height; anything else still scrolls the body. The quiet hairline bar, never the browser's. */}
        <div
          className={`sa-quiet-scroll min-h-0 flex-1 overflow-y-auto ${bare ? "flex flex-col" : ""} ${bare || flush ? "" : `px-6 pb-6 ${eyebrow || subtitle ? "pt-4" : ""} ${full ? "" : "max-[599px]:px-5 max-[599px]:pt-4"}`} ${bodyClassName}`}
        >
          {subtitle && !bare ? (
            <p className="m-0 mb-4 text-body-sm text-[color-mix(in_srgb,var(--brand-ink)_72%,transparent)] min-[600px]:hidden">
              {subtitle}
            </p>
          ) : null}
          {children}
        </div>
        {footer ? (
          <footer className="shrink-0 border-t border-[var(--brand-line)] px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] max-[599px]:px-5 max-[599px]:pt-3">
            {footer}
          </footer>
        ) : null}
      </section>
    </ModalDialog>
  );
}
