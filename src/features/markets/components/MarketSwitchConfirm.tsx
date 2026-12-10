"use client";

import { useRef } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

const button =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

/**
 * Asked before the market changes while the bag holds items (UAE-G862: the bag was swapped for the
 * other market's without a word). Each market has its own bag and prices; the current one is kept.
 * "Stay" has the focus: the safe answer.
 */
export function MarketSwitchConfirm({
  current,
  target,
  onConfirm,
  onCancel,
}: {
  /** The market the shopper is in now, by name. */
  current: string;
  /** The market asked for, by name; null: nothing to ask. */
  target: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useShopCopy();
  const stayRef = useRef<HTMLButtonElement>(null);
  if (!target) return null;
  return (
    <ModalDialog
      open
      onClose={onCancel}
      labelledBy="market-switch-title"
      describedBy="market-switch-body"
      initialFocus={stayRef}
      className="z-[1300]"
    >
      <div className="absolute inset-0 bg-ink/45" aria-hidden="true" onClick={onCancel} />
      <div className="absolute inset-x-4 bottom-4 mx-auto max-w-md rounded-md border border-bone bg-cream p-5 text-ink shadow-lg sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2">
        <h2 id="market-switch-title" className="m-0 text-base font-semibold">
          {t("market.switchConfirm.title", { market: target })}
        </h2>
        <p id="market-switch-body" className="mt-2 mb-4 text-sm text-ink/80">
          {t("market.switchConfirm.body", { current })}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={`${button} border-0 bg-ink text-white hover:bg-copper`} onClick={onConfirm}>
            {t("market.switchConfirm.switch", { market: target })}
          </button>
          <button
            ref={stayRef}
            type="button"
            className={`${button} border border-ink/30 bg-transparent text-ink hover:border-ink`}
            onClick={onCancel}
          >
            {t("market.switchConfirm.stay", { market: current })}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
