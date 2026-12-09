import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { isFreeShippingOffer, type PromotionOffer } from "../types/promotions";
import { structuredSpendAmount, unlockThresholdAmount } from "./freeShippingThreshold";


function trimmed(value: string | null | undefined): string | null {
  const next = value?.trim();
  return next ? next : null;
}

/** Customer copy only. Reason codes and snake-case tokens are not shown. */
function safeBackendMessage(message: string | null | undefined, reason: string): string | null {
  const text = trimmed(message);
  if (!text || text === reason) return null;
  if (/^[A-Z0-9_]+$/.test(text)) return null;
  return text;
}

/**
 * True when the server says nothing is left to spend ("0.00"): the spend is met, so there is
 * no "Spend AED 0.00 to unlock" line to show. The offer may still wait on something else (a
 * priced delivery method for free delivery), which the bag cannot say yet.
 */
function nothingLeftToSpend(amount: string): boolean {
  const value = Number(amount);
  return Number.isFinite(value) && value <= 0;
}

function spendToUnlock(amount: string, currency: string | null, label: string, t: Translator): string {
  return t("promotions.qualify.spendToUnlock", { amount: formatMoney(Number(amount), currency), offer: label });
}

/**
 * Informational qualification copy. Applied state comes only from `promotions.applied`.
 * Returns null when there is nothing safe to say.
 */
export function offerQualificationMessage(
  offer: PromotionOffer,
  currency: string | null,
  options?: { shippingApplied?: boolean },
  t: Translator = pageTranslator(),
): string | null {
  const status = offer.qualification?.status;
  if (status === "ELIGIBLE") return null;

  const reason = offer.rejected?.reason ?? null;
  const pendingReason = offer.qualification?.pendingReason ?? null;

  if (status === "PENDING" || reason === "PAYMENT_METHOD_REQUIRED" || reason === "SHIPPING_METHOD_REQUIRED") {
    const pending = pendingReason ?? reason;
    if (pending === "PAYMENT_METHOD_REQUIRED") return t("promotions.qualify.paymentPending");
    if (pending === "SHIPPING_METHOD_REQUIRED") return t("promotions.qualify.shippingPending");
    return null;
  }

  if (reason === "MIN_ELIGIBLE_SUBTOTAL") {
    const backend = safeBackendMessage(offer.rejected?.message, reason);
    if (backend) return backend;
    const remaining =
      trimmed(offer.qualification?.remainingAmount) ?? trimmed(offer.rejected?.remainingAmount);
    if (remaining) {
      if (nothingLeftToSpend(remaining)) return null;
      return spendToUnlock(remaining, currency, t("promotions.qualify.thisOffer"), t);
    }
    return t("promotions.qualify.moreEligible");
  }

  if (reason === "MIN_ORDER_QUANTITY" || reason === "MIN_ELIGIBLE_QUANTITY") {
    // "Add 2 more items to get 15% off." when the server counts the items (gaps 3, 31).
    const remaining = Number(offer.qualification?.remainingQuantity);
    const benefit = trimmed(offer.qualification?.benefitLabel);
    if (Number.isInteger(remaining) && remaining > 0 && benefit) {
      return t("promotions.qualify.addItemsFor", { count: remaining, benefit });
    }
    return t(reason === "MIN_ORDER_QUANTITY" ? "promotions.qualify.moreItems" : "promotions.qualify.moreEligible");
  }

  if (reason === "REQUIRED_PRODUCT_MISSING") {
    return t("promotions.qualify.requiredItem");
  }

  if (
    reason === "LOYALTY_NOT_AVAILABLE" ||
    reason === "LOYALTY_TIER_REQUIRED" ||
    reason === "LOYALTY_TIER_MISMATCH" ||
    reason === "LOYALTY_MEMBER_REQUIRED" ||
    reason === "CUSTOMER_TIER" ||
    reason === "REQUIRED_TIER"
  ) {
    return (
      safeBackendMessage(offer.rejected?.message, reason) ??
      t("promotions.qualify.rewardsStatus")
    );
  }

  if (reason === "MIN_ORDER" || offer.qualification?.remainingAmount || offer.qualification?.minOrderAmount) {
    const remaining =
      trimmed(offer.qualification?.remainingAmount) ?? trimmed(offer.rejected?.remainingAmount);
    const title = trimmed(offer.title) ?? trimmed(offer.label);
    const freeShipping = isFreeShippingOffer(offer);
    if (remaining) {
      if (nothingLeftToSpend(remaining)) return null;
      // A free-delivery offer has nothing left to unlock once delivery is already free.
      if (freeShipping && options?.shippingApplied) return null;
      return spendToUnlock(
        remaining,
        currency,
        title ?? t(freeShipping ? "promotions.qualify.freeShipping" : "promotions.qualify.thisOffer"),
        t,
      );
    }
    const threshold = unlockThresholdAmount(offer) ?? structuredSpendAmount(offer);
    if (threshold) return spendToUnlock(threshold, currency, title ?? t("promotions.qualify.thisOffer"), t);
  }

  return null;
}
