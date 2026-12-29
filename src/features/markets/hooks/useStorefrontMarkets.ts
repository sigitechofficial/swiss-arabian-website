"use client";

import { usePathname } from "next/navigation";
import { useApiQuery } from "@/lib/api/queryHooks";
import { isTransientFailure, retryTransientFailures } from "@/lib/api/queryRetry";
import { isShopUnavailablePath } from "@/lib/storefront/brand";
import { marketsKeys } from "../api/markets.keys";
import { fetchStorefrontMarkets } from "../api/markets.service";
import { useServerMarkets } from "../ServerMarketsProvider";

/** While the list can't be read for a passing reason, it is asked again this often. */
export const MARKETS_RECHECK_MS = 15_000;

/**
 * The brand's markets on this address: what every page's market depends on. A server restart
 * or a dropped connection must not leave the page on "We couldn't confirm this site's market"
 * until a manual reload (U171, 2026-12-01): a transient failure is retried with growing waits,
 * then checked again every 15 s; the market is confirmed as soon as the list arrives.
 */
export function useStorefrontMarkets() {
  const pathname = usePathname();
  // The server layout's list: in the first HTML, then refreshed at once (a cached page's list may
  // be minutes old, so it counts as stale).
  const server = useServerMarkets();
  return useApiQuery(marketsKeys.list(), fetchStorefrontMarkets, {
    initialData: server ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
    enabled: !isShopUnavailablePath(pathname),
    retry: retryTransientFailures(4),
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    refetchInterval: (query) =>
      query.state.status === "error" && isTransientFailure(query.state.error) ? MARKETS_RECHECK_MS : false,
  });
}
