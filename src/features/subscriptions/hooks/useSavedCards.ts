"use client";

import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";

import { listPaymentInstruments, type PaymentInstrumentSummary } from "../api/paymentInstrument.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSubscriptionMarket } from "./useSubscriptionContext";

/** The shopper's saved cards for this market, as every part of a page should read them. */
export type SavedCardsAnswer =
  | { status: "loading" }
  | { status: "failed"; error: Error; retry: () => void }
  /** No saved card (also: this brand has no subscriptions, or no market is known here). */
  | { status: "none" }
  | { status: "some"; zoneCode: string; cards: PaymentInstrumentSummary[] };

/**
 * UAE-G1264: one answer about the shopper's saved cards (cards saved for subscriptions), so the
 * Payments page's list and its "No saved cards" panel can never disagree. Cards no longer usable
 * (REVOKED) are not saved cards. One request per market: every caller shares the query key.
 */
export function useSavedCards(): SavedCardsAnswer {
  const shipped = brandFeatureEnabled("subscriptions");
  const market = useSubscriptionMarket();
  const zoneCode = market.status === "ready" ? market.market.zoneCode : "";
  const cards = useApiQuery(subscriptionKeys.instruments(zoneCode), () => listPaymentInstruments(zoneCode), {
    enabled: shipped && zoneCode !== "",
  });
  if (!shipped || market.status === "unavailable") return { status: "none" };
  if (market.status === "pending" || cards.isPending) return { status: "loading" };
  if (cards.isError) return { status: "failed", error: cards.error, retry: () => void cards.refetch() };
  const rows = cards.data.filter((card) => card.status !== "REVOKED");
  return rows.length ? { status: "some", zoneCode, cards: rows } : { status: "none" };
}
