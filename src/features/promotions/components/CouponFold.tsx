"use client";

import type { ReactNode } from "react";
import { couponBox, couponLabel, couponOpenLink } from "@/styles/cartChrome";

/**
 * A promo-code or gift-card box. `foldable`: one line ("Promo code +") until the shopper opens it,
 * so the checkout summary's totals stay in view on a laptop screen (QA-73: promo code + gift card
 * took 245px of a 752px column). `asLink`: the same fold behind an underlined "+ Redeem a gift card"
 * line (owner, 2026-12-17). Open while something is applied, so it is never hidden.
 */
export function CouponFold({
  label,
  foldable = false,
  asLink = false,
  open = false,
  children,
}: {
  label: string;
  foldable?: boolean;
  asLink?: boolean;
  open?: boolean;
  children: ReactNode;
}) {
  if (asLink) {
    return (
      <details className={`${couponBox} group/fold`} data-coupon="" open={open || undefined}>
        <summary className={couponOpenLink}>
          <span aria-hidden="true" className="text-title leading-none font-light group-open/fold:rotate-45 transition-transform motion-reduce:transition-none">
            +
          </span>
          <span className="underline underline-offset-4">{label}</span>
        </summary>
        {children}
      </details>
    );
  }
  if (!foldable) {
    return (
      <div className={couponBox} data-coupon="">
        <p className={couponLabel}>{label}</p>
        {children}
      </div>
    );
  }
  return (
    <details className={`${couponBox} group/fold`} data-coupon="" open={open || undefined}>
      <summary
        className={`${couponLabel} flex min-h-11 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden`}
      >
        {label}
        <span aria-hidden="true" className="text-body-lg leading-none group-open/fold:rotate-45 transition-transform motion-reduce:transition-none">
          +
        </span>
      </summary>
      {children}
    </details>
  );
}
