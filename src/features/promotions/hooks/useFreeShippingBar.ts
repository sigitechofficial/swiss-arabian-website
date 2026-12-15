"use client";

import { firstCurrencyCode } from "@/lib/format/money";
import { useCartStore } from "@/stores/useCartStore";
import { NO_FREE_DELIVERY } from "../types/promotions";
import { useApplicablePromotions } from "./useApplicablePromotions";

/**
 * The bag's free-delivery bar, as the server decided it (UAE-G449): the `freeDelivery` block of the
 * bag's promotion quote. The website draws it; it never works out a threshold or compares amounts.
 */
export function useFreeShippingBar() {
  const promotions = useCartStore((s) => s.promotions);
  const totals = useCartStore((s) => s.totals);
  const syncing = useCartStore((s) => s.syncing);
  const { data } = useApplicablePromotions();
  const snapshot = data?.promotions ?? promotions;
  const freeDelivery = data?.freeDelivery ?? NO_FREE_DELIVERY;
  const currency = firstCurrencyCode(
    freeDelivery.currencyCode,
    snapshot?.context?.currencyCode,
    totals?.currency,
  );
  const quotePending = syncing && totals == null;
  const unlocked = freeDelivery.state === "UNLOCKED";
  // The server's numbers per state; nothing is worked out or filled in here.
  // Kept once reached too, so the bar still says where free delivery starts (QA-76).
  const threshold = freeDelivery.state === "NONE" ? null : freeDelivery.threshold;
  const remaining = freeDelivery.state === "IN_PROGRESS" ? freeDelivery.remaining : null;
  /** Whole percent (0–100) from the server; null when there is no bar. */
  const progressPercent = freeDelivery.progressPercent;
  return {
    freeDelivery,
    /** A bar is shown: free delivery is unlocked, or the bag is on its way to it. */
    showBar: freeDelivery.state !== "NONE",
    unlocked,
    threshold,
    remaining,
    progressPercent,
    currency,
    snapshot,
    offers: data?.offers ?? [],
    /** The market's standard delivery method (the bag's estimate), when the server sent it. */
    standardMethodCode: totals?.shippingMethodCode ?? null,
    quotePending,
    /** UAE-G1075: offer goals count another total in this bag (a code): say what this one counts. */
    basesDiffer: Boolean(data?.basesDiffer),
  };
}
