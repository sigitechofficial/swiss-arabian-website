"use client";

import type { RefObject } from "react";
import { BusyLabel, BusySweep, busyButtonProps } from "@/components/ui/BusyContent";
import { usePinnedCheckoutBar } from "@/hooks/usePinnedCheckoutBar";
import { Button } from "../../ui";
import { useSapilCopy } from "../../i18n/SapilCopy";

/** Sapil's columns stack at this width (theme.css `max-900`). */
const STACKED = "(max-width: 900px)";
const BAR_HEIGHT = 76;

/**
 * Phones and tablets (Azure QA-98): the bag page lists the lines, offers and the summary before its
 * Checkout button. This bar keeps the total and Checkout at the bottom of the screen until the
 * summary's own button is in view (the rule shared with Swiss Arabian, `usePinnedCheckoutBar`).
 */
export function SapilStickyCheckout({
  total,
  label,
  disabled,
  busy,
  busyStatus,
  onCheckout,
  summaryButtonRef,
}: {
  /** the total as written on the page (Sapil's money format); null before the first quote */
  total: string | null;
  label: string;
  disabled: boolean;
  busy: boolean;
  busyStatus: string;
  onCheckout: () => void;
  summaryButtonRef: RefObject<HTMLElement | null>;
}) {
  const t = useSapilCopy();
  const shown = usePinnedCheckoutBar({ stackedQuery: STACKED, summaryButtonRef, ready: total != null || busy, barHeight: BAR_HEIGHT });
  if (!shown) return null;
  return (
    <div
      data-sapil="sticky-checkout"
      className="below-bar-fill [--below-bar:var(--sapil-white)] fixed inset-x-0 bottom-0 z-[60] flex flex-wrap items-center gap-[12px] border-t border-sapil-line bg-[rgba(255,253,250,.96)] px-[16px] pt-[12px] pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(60,45,30,.25)] backdrop-blur"
    >
      <p className="m-0 flex shrink-0 flex-col leading-tight">
        <span className="text-[12px] font-[600] uppercase tracking-[.08em] text-sapil-muted">{t("bag.total")}</span>
        <span className="relative overflow-hidden text-[18px] font-[700] tabular-nums">
          {total ? <bdi dir="ltr">{total}</bdi> : <span className="inline-block h-[0.9em] w-[5em] rounded-[4px] bg-sapil-sand align-middle" aria-hidden="true" />}
          {busy ? <BusySweep /> : null}
        </span>
      </p>
      <Button
        onClick={onCheckout}
        disabled={disabled}
        {...busyButtonProps(busy)}
        className="relative min-w-[min(100%,9rem)] flex-1 overflow-hidden !h-[48px] !rounded-[14px] !text-[15px] aria-busy:!opacity-100 aria-busy:cursor-progress"
      >
        <BusyLabel fill busy={busy} status={busyStatus}>
          <span className="min-w-0 truncate">{label}</span>
        </BusyLabel>
      </Button>
    </div>
  );
}
