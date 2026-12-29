"use client";

import { useOptionalMarket } from "@/providers/MarketProvider";

/**
 * A market's name as the country switch writes it, in the page's language ("الإمارات العربية المتحدة"). `fallback`: the
 * server's own name, for a market that is not (or no longer) offered here.
 */
export function useMarketNameByCode(): (marketCode: string | undefined, fallback: string) => string {
  const markets = useOptionalMarket()?.regionOptions;
  return (marketCode, fallback) => markets?.find((market) => market.id === marketCode)?.label ?? fallback;
}
