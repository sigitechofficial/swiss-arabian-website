"use client";

import { useCallback, useContext } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { useOptionalMarket } from "@/providers/MarketProvider";
import { marketsKeys } from "../api/markets.keys";
import type { StorefrontMarketListResponse } from "../types/market";
import { readMarketMerchSettings } from "../utils/marketMerchSettings";

/**
 * The shopper's market's per-line limit (Markets → max quantity per line), read when asked from
 * the market list the page has already loaded (`useStorefrontMarkets`), never fetched here: every
 * Add button holds a new bag line to it before the bag has answered (owner, 2026-12-22: quick taps
 * ran the bag count past 9). Null until the list is loaded, outside a market page or a query
 * client, or when the market sets none; the bag's own answer then decides.
 */
export function useMarketLineLimit(): () => number | null {
  const client = useContext(QueryClientContext);
  const marketId = useOptionalMarket()?.marketId?.trim();
  return useCallback(() => {
    const data = client?.getQueryData<StorefrontMarketListResponse>(marketsKeys.list());
    if (!data) return null;
    const market = data.markets.find((m) => m.zoneCode === marketId) ?? data.defaultMarket ?? null;
    return readMarketMerchSettings(market).maxQuantityPerLine;
  }, [client, marketId]);
}
