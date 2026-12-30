"use client";

import { useMemo } from "react";
import { useQuery, type QueryKey } from "@tanstack/react-query";
import { useContentTokenValues } from "@/features/cms/hooks/useContentTokenValues";
import { fillContentData, namesToken } from "@/features/cms/utils/contentTokens";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import type { StorefrontContextInput } from "@/lib/storefront/context";

/**
 * A product / collection / category the server rendered for the storefront's
 * default market (catalog pages are prerendered). When the shopper's market is
 * another one, the browser loads that market's version instead.
 *
 * `live`: the prerendered copy is only the first paint. The browser always loads the shopper's
 * market version and shows it once it arrives (UAE-G452): a product page's price, stock and
 * "Only N left" are the backend's answer now, never a copy up to the revalidation period old.
 */
export function useMarketDocument<T>(options: {
  server: T | null;
  /** Market the server rendered `server` for ("" when unknown). */
  serverZoneCode?: string | null;
  queryKey: (zoneCode: string | null | undefined) => QueryKey;
  fetch: (market: StorefrontContextInput) => Promise<T | null>;
  /** Also load in the browser when the server had nothing (default true). */
  fetchWhenMissing?: boolean;
  /**
   * Always load the shopper's market version in the browser and prefer it over the server copy
   * (default false): a product page's live price and stock (UAE-G452), or an admin discount preview.
   */
  live?: boolean;
}) {
  const fetchWhenMissing = options.fetchWhenMissing ?? true;
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const otherMarket = Boolean(
    zoneCode && options.serverZoneCode && zoneCode !== options.serverZoneCode,
  );
  const query = useQuery({
    queryKey: options.queryKey(market?.zoneCode),
    queryFn: () => options.fetch(market!),
    enabled:
      Boolean(market) &&
      (options.live === true || otherMarket || (fetchWhenMissing && !options.server)),
    retry: false,
  });
  const loaded = otherMarket
    ? (query.data ?? null)
    : options.live === true
      ? (query.data ?? options.server ?? null)
      : (options.server ?? query.data ?? null);
  // `{deliveryDays}` and the others in its texts, as the server fills its own copy (ST-56).
  const tokens = useContentTokenValues();
  const data = useMemo(() => (namesToken(loaded) ? fillContentData(loaded, tokens) : loaded), [loaded, tokens]);
  return { data, otherMarket, query };
}
