"use client";

import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { fetchSitePages } from "../api/sitePages.service";
import { pickCataloguePage } from "../utils/pickMarketPage";

/**
 * The address of the market's product catalogue page, or null while it publishes none: then there
 * is nothing to link to. Published in the admin (Website, Pages & policies), the link comes by itself.
 */
export function useCataloguePath(): string | null {
  const zoneCode = useSelectedCatalogMarket()?.zoneCode?.trim() ?? "";
  const query = useQuery({
    queryKey: ["site-pages", "catalogue", zoneCode],
    queryFn: async () => pickCataloguePage(await fetchSitePages(zoneCode))?.path ?? null,
    enabled: Boolean(zoneCode),
    staleTime: 60_000,
  });
  return query.data ?? null;
}
