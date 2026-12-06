"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api/apiClient";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { BRAND_SOCIAL_NETWORKS, SOCIAL_NETWORKS, type BrandSocialNetwork } from "./socialNetworks";

/** One of the brand's social profiles, ready to draw. */
export type BrandSocialLink = {
  network: BrandSocialNetwork;
  url: string;
  label: string;
  icon: ReactNode;
};

/**
 * The brand's social profiles from the server's `socialLinks` (SEO Management → Brand identity,
 * UAE-G456), in the server's order. A network this website has no icon for is not drawn.
 */
export function brandSocialLinks(raw: unknown): BrandSocialLink[] {
  const list = (raw as { socialLinks?: unknown } | null)?.socialLinks;
  if (!Array.isArray(list)) return [];
  return list.flatMap((row) => {
    const network = (row as { network?: unknown } | null)?.network;
    const url = (row as { url?: unknown } | null)?.url;
    if (typeof url !== "string" || !url) return [];
    if (!(BRAND_SOCIAL_NETWORKS as readonly unknown[]).includes(network)) return [];
    const known = network as BrandSocialNetwork;
    return [{ network: known, url, ...SOCIAL_NETWORKS[known] }];
  });
}

export const brandSocialKeys = {
  market: (zoneCode: string) => ["brand-social", zoneCode] as const,
};

/** The brand's social profiles for the shopper's market: the one list both footers and the home reels read. */
export function useBrandSocialLinks(): BrandSocialLink[] {
  const zoneCode = useSelectedCatalogMarket()?.zoneCode ?? "";
  const { data } = useQuery({
    queryKey: brandSocialKeys.market(zoneCode),
    queryFn: async () =>
      brandSocialLinks(
        await apiGet<unknown>(
          `/storefront/website/seo/brand-identity?${new URLSearchParams({ zoneCode }).toString()}`,
          { skipAuth: true },
        ),
      ),
    enabled: Boolean(zoneCode),
    staleTime: 60_000,
  });
  return data ?? [];
}
