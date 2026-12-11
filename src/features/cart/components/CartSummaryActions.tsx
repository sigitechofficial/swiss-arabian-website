"use client";

import type { ReactNode, Ref } from "react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";
import {
  cartContinue,
  cartCta,
  cartCtaGlyph,
  cartLateNotes,
} from "@/styles/cartChrome";

/**
 * The bag summary's actions, in a fixed order (C52, C108): "Proceed to checkout", then "Continue
 * shopping", then the notes that load late (Tabby, Tamara, points) in their own spaced block. The
 * notes never sit above or between the two buttons: loading late, they pushed the checkout button
 * down, and between the buttons they touched "Continue shopping".
 */
export function CartSummaryActions({
  checkoutRef,
  checkoutLabel,
  checkoutDisabled,
  busy = false,
  busyStatus = "",
  onCheckout,
  continueLabel,
  lateNotes,
}: {
  checkoutRef?: Ref<HTMLButtonElement>;
  checkoutLabel: string;
  checkoutDisabled: boolean;
  /** The bag is being updated or checked: the label stays, a sweep crosses the button (QA-72). */
  busy?: boolean;
  /** What screen readers hear while busy. */
  busyStatus?: string;
  onCheckout: () => void;
  continueLabel: string;
  /** Instalment and points notes: shown after both buttons. */
  lateNotes?: ReactNode;
}) {
  return (
    <>
      <button
        ref={checkoutRef}
        type="button"
        className={cartCta}
        onClick={onCheckout}
        disabled={checkoutDisabled}
        {...busyButtonProps(busy)}
      >
        <BusyLabel fill busy={busy} status={busyStatus}>
          <span>{checkoutLabel}</span>
          <span className={cartCtaGlyph} aria-hidden="true">
            ↗
          </span>
        </BusyLabel>
      </button>
      <LocaleLink className={cartContinue} href="/products">
        {continueLabel}
      </LocaleLink>
      <div className={cartLateNotes} data-cart-late-notes>
        {lateNotes}
      </div>
    </>
  );
}
