"use client";

import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { useMarket } from "@/providers/MarketProvider";
import type { MarketShippingFacts } from "../types/pdpShipping";

/**
 * The selected market's cash on delivery and policy pages. Until the browser has its own answer,
 * the server's is shown when it was made for the same market.
 */
export function useMarketShippingFacts(
  server: MarketShippingFacts | null,
  serverZoneCode: string | null,
): MarketShippingFacts {
  const { marketId } = useMarket();
  const { delivery, currency } = useMarketDelivery();
  const policies = usePolicyLinks();
  const fallback = !marketId || marketId === serverZoneCode ? server : null;
  return {
    cashOnDelivery: delivery ? delivery.cashOnDelivery : (fallback?.cashOnDelivery ?? null),
    currencyCode: currency ?? fallback?.currencyCode ?? null,
    policies: Object.keys(policies).length ? policies : (fallback?.policies ?? {}),
  };
}
