"use client";

import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { fetchMarketPolicies, type MarketPolicies } from "../api/sitePages.service";

export const policyLinkKeys = {
  market: (zoneCode: string) => ["site-pages", "policies", zoneCode] as const,
};

/**
 * The market's published page for each policy type (one at most, UAE-G457), as the backend
 * lists it. A type the market does not publish is missing: say its name without a link, never a
 * path the website assumes.
 */
export function usePolicyLinks(): MarketPolicies {
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode?.trim() ?? "";
  const query = useQuery({
    queryKey: policyLinkKeys.market(zoneCode),
    queryFn: () => fetchMarketPolicies(zoneCode),
    enabled: Boolean(zoneCode),
    staleTime: 60_000,
  });
  return query.data ?? {};
}
