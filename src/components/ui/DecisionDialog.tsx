"use client";

import { useId, useRef, type ReactNode } from "react";
import { BusyLabel } from "./BusyContent";
import { ModalDialog } from "./ModalDialog";
import { ON_BOTTOM_BARS } from "@/lib/layout/bottomBar";
import { useBottomCard } from "@/lib/layout/useBottomCard";

export type DecisionAction = {
  label: string;
  onClick: () => void;
  /** Not pressable yet (e.g. until a confirmation word is typed). */
  disabled?: boolean;
  /** Working: the button says `busyStatus` to screen readers and shows a spinner. */
  busy?: boolean;
  busyStatus?: string;
  /** An irreversible answer (delete the account): red instead of the brand accent. */
  tone?: "danger";
};

/**
 * A question the shopper must answer before anything happens (owner, 2026-12-12: "Your order has
 * changed" and the market switch looked poor on Swiss Arabian, and Sapil had only a toast).
 *
 * - One look for both brands from the shared brand tokens (`--brand-surface`, `--brand-ink`,
 *   `--brand-accent`, `--brand-on-accent`, `--brand-line`, `--brand-muted`, the corner radii and
 *   the heading typeface; root-tokens.css of each brand), so no brand checks in the code.
 * - Phones (under 600px): a sheet from the bottom with the actions kept in view; wider: a centred
 *   panel about 480px wide.
 * - Focus starts on the title, never on an action: a held or repeated Enter from the button that
 *   opened it must not confirm anything unread (UAE-G378). Escape, Back and the backdrop give the
 *   safe answer (`onDismiss`). The page behind is inert (ModalDialog).
 * - `primary` is the strongest button; `secondary` the quieter one. On phones the primary is on top.
 */
export function DecisionDialog({
  open,
  title,
  intro,
  children,
  primary,
  secondary,
  onDismiss,
  zIndexClass = "z-[1400]",
}: {
  open: boolean;
  /** The question; may carry a small icon (a market's flag) before its words. */
  title: ReactNode;
  /** One or two sentences under the title, read with it. */
  intro?: ReactNode;
  /** What the shopper decides about (a list of changes, totals …). */
  children?: ReactNode;
  /** Left out when there is nothing to do but close (e.g. "you can't delete your account yet"). */
  primary?: DecisionAction;
  secondary?: DecisionAction;
  /** The safe answer: Escape, Back, the backdrop. */
  onDismiss: () => void;
  zIndexClass?: string;
}) {
  const titleId = useId();
  const introId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <ModalDialog
      open={open}
      onClose={onDismiss}
      labelledBy={titleId}
      describedBy={intro ? introId : undefined}
      initialFocus={heading}
      className={zIndexClass}
    >
      <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--brand-ink)_45%,transparent)]" aria-hidden="true" onClick={onDismiss} />
      <section
        data-decision-dialog
        className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[var(--brand-panel-radius)] bg-[var(--brand-surface)] text-[var(--brand-ink)] shadow-[0_-8px_32px_rgba(0,0,0,0.18)] min-[600px]:inset-0 min-[600px]:m-auto min-[600px]:h-fit min-[600px]:max-h-[85dvh] min-[600px]:w-[min(480px,calc(100vw-48px))] min-[600px]:rounded-[var(--brand-panel-radius)] min-[600px]:shadow-[0_16px_48px_rgba(0,0,0,0.2)]"
      >
        <div className="overflow-y-auto px-6 pt-6 pb-2">
          <h2
            ref={heading}
            id={titleId}
            tabIndex={-1}
            dir="auto"
            className="m-0 font-[family-name:var(--brand-font-heading,inherit)] text-title-lg leading-tight font-semibold outline-none"
          >
            {title}
          </h2>
          {intro ? (
            // Each line takes its direction from its own words: a sentence still in English on an
            // Arabic page (awaiting translation) reads left to right, not "UAE Stay in" (2026-12-12).
            <div id={introId} dir="auto" className="mt-2 text-body leading-normal text-[var(--brand-muted)]">
              {intro}
            </div>
          ) : null}
          {children ? <div className="mt-4">{children}</div> : null}
        </div>
        <div className="flex flex-col gap-3 border-t border-[var(--brand-line)] px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] min-[600px]:flex-row-reverse min-[600px]:flex-wrap min-[600px]:pb-6">
          {primary ? <DecisionButton kind="primary" action={primary} /> : null}
          {secondary ? <DecisionButton kind="secondary" action={secondary} /> : null}
        </div>
      </section>
    </ModalDialog>
  );
}

function DecisionButton({ kind, action }: { kind: "primary" | "secondary"; action: DecisionAction }) {
  const base =
    "inline-flex min-h-12 flex-1 min-[600px]:flex-auto min-[600px]:whitespace-nowrap cursor-pointer items-center justify-center rounded-[var(--brand-button-radius)] px-5 text-body font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]";
  const look =
    kind === "primary" && action.tone === "danger"
      ? "border-0 bg-red-700 text-white hover:bg-red-800"
      : kind === "primary"
        ? "border-0 bg-[var(--brand-accent)] text-[var(--brand-on-accent)] hover:brightness-110"
        : "border border-[var(--brand-line)] bg-transparent text-[var(--brand-ink)] hover:border-[var(--brand-ink)]";
  return (
    <button
      type="button"
      dir="auto"
      className={`${base} ${look} disabled:cursor-not-allowed disabled:opacity-45`}
      onClick={action.onClick}
      disabled={action.disabled || action.busy}
      aria-busy={action.busy || undefined}
    >
      <BusyLabel busy={Boolean(action.busy)} status={action.busyStatus ?? action.label}>
        {action.label}
      </BusyLabel>
    </button>
  );
}

/** A "what changed" list for a DecisionDialog: one row per change, an optional old → new. */
export function DecisionChangeList({
  rows,
}: {
  rows: Array<{ key: string; text: ReactNode; from?: string; to?: string }>;
}) {
  if (rows.length === 0) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.map((row) => (
        <li
          key={row.key}
          className="flex items-baseline justify-between gap-4 rounded-[var(--brand-field-radius)] border border-[var(--brand-line)] px-3 py-2 text-body-sm"
        >
          <span dir="auto" className="min-w-0 [overflow-wrap:anywhere]">{row.text}</span>
          {row.to ? (
            <span className="shrink-0 tabular-nums whitespace-nowrap" dir="ltr">
              {row.from ? <s className="me-2 text-[var(--brand-muted)]">{row.from}</s> : null}
              <strong>{row.to}</strong>
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Old → new totals for a DecisionDialog. */
export function DecisionTotals({
  rows,
}: {
  rows: Array<{ key: string; label: string; from?: string; to: string }>;
}) {
  return (
    <dl className="m-0 mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-t border-[var(--brand-line)] pt-4 text-body">
      {rows.map((row) => (
        <div key={row.key} className="contents">
          <dt>{row.label}</dt>
          <dd className="m-0 text-end tabular-nums whitespace-nowrap" dir="ltr">
            {row.from ? <s className="me-2 text-[var(--brand-muted)]">{row.from}</s> : null}
            <strong className="text-title-sm">{row.to}</strong>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The same question as a card that does not block the page (the country prompt): bottom corner on
 * wide screens, along the bottom on phones, above any pinned or campaign bar. It reports the room it
 * takes, so the chat button and other floating buttons sit above it, never over its actions (owner
 * 2026-12-12). Focus is not moved: the shopper can keep shopping and answer when they like.
 */
export function DecisionCard({
  title,
  intro,
  primary,
  secondary,
  cardKey,
  onDismiss,
  dismissLabel,
}: {
  title: ReactNode;
  intro?: ReactNode;
  primary: DecisionAction;
  secondary?: DecisionAction;
  /** Which card this is, for the floating stack (two cards can show at once). */
  cardKey: string;
  /** The safe answer for a × in the corner and Escape inside the card (tester 2026-12-13). */
  onDismiss?: () => void;
  /** The × button's name in the page's language; required with `onDismiss`. */
  dismissLabel?: string;
}) {
  const titleId = useId();
  const introId = useId();
  const ref = useRef<HTMLElement>(null);
  useBottomCard(ref, cardKey);
  return (
    <section
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={intro ? introId : undefined}
      data-decision-card
      style={{ bottom: ON_BOTTOM_BARS("16px") }}
      // Not modal, so Escape only answers while focus is inside the card.
      onKeyDown={(event) => {
        if (event.key === "Escape" && onDismiss) {
          event.stopPropagation();
          onDismiss();
        }
      }}
      className="fixed inset-x-4 z-[1300] mx-auto max-w-[440px] rounded-[var(--brand-panel-radius)] border border-[var(--brand-line)] bg-[var(--brand-surface)] p-5 text-[var(--brand-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.16)] min-[600px]:inset-x-auto min-[600px]:end-6 min-[600px]:w-[min(440px,calc(100vw-48px))]"
    >
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className="absolute end-2 top-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--brand-ink)] hover:bg-[color-mix(in_srgb,var(--brand-ink)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-accent)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      ) : null}
      <h2
        id={titleId}
        dir="auto"
        className={`m-0 font-[family-name:var(--brand-font-heading,inherit)] text-title-sm leading-tight font-semibold ${onDismiss ? "pe-10" : ""}`}
      >
        {title}
      </h2>
      {intro ? (
        <div id={introId} dir="auto" className="mt-2 text-body-sm leading-normal text-[var(--brand-muted)]">
          {intro}
        </div>
      ) : null}
      <div className="mt-4 flex flex-col gap-3 min-[600px]:flex-row-reverse min-[600px]:flex-wrap">
        <DecisionButton kind="primary" action={primary} />
        {secondary ? <DecisionButton kind="secondary" action={secondary} /> : null}
      </div>
    </section>
  );
}
