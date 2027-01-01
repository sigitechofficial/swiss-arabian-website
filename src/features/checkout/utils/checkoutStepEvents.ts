import { googleAddPaymentInfo, googleAddShippingInfo } from "@/lib/analytics/googleEvents";
import { checkoutItems } from "@/lib/analytics/useAdEvents";
import { appliedCouponCodes } from "@/features/promotions/types/promotions";
import type { CheckoutSessionResponse } from "../types/checkout";

type Step = "shipping" | "payment";

/** Steps already told to Google on this page: once per checkout and chosen method. */
const reported = new Set<string>();

/** The checkout's money and codes as Google's checkout events carry them. */
export function checkoutEventDetails(session: CheckoutSessionResponse) {
  return {
    value: session.totalsEstimate?.total == null ? null : Number(session.totalsEstimate.total),
    currency: session.currency,
    coupons: appliedCouponCodes(session.promotions ?? session.promotionSnapshot),
  };
}

/**
 * Google's "shipping info" and "payment info" given. This checkout is one page, so both are sent when
 * the server accepted them: delivery when the shopper picks a method or places the order, payment when
 * the order is placed. Another method is sent again. Never breaks the checkout.
 */
export function reportCheckoutStep(
  step: Step,
  session: CheckoutSessionResponse,
  methodCode: string | null | undefined,
): void {
  const key = `${session.checkoutSessionId}|${step}|${methodCode ?? ""}`;
  if (reported.has(key)) return;
  try {
    const send = step === "shipping" ? googleAddShippingInfo : googleAddPaymentInfo;
    if (send(checkoutItems(session.items ?? []), checkoutEventDetails(session), methodCode)) reported.add(key);
  } catch {
    // measurement only
  }
}
