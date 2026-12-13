"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useApiQuery } from "@/lib/api/queryHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { promotionKeys } from "../api/promotions.keys";
import { fetchPromotionDiscovery } from "../api/discovery.service";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { primeProductPromoPrices } from "./useProductDisplayPrice";

export function usePromotionDiscovery(productIds: string[] = []) {
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode);
  const customerId = useAuthStore((state) => state.user?.id ?? null);
  // The page's language, not the document's: after a language switch the offers are asked for
  // again in the new language instead of an earlier answer staying in the cache (QA-97).
  const locale = useShopLocale();
  const key = [...new Set(productIds)].sort().join(",");
  const client = useQueryClient();
  return useApiQuery(
    promotionKeys.discovery(zoneCode ?? null, customerId, key, locale),
    async () => {
      const discovery = await fetchPromotionDiscovery(productIds, locale);
      // The same answer gives these products' promo prices: every price on the screen reuses it.
      primeProductPromoPrices(client, { zoneCode: zoneCode ?? null, customerId, locale }, productIds, discovery);
      return discovery;
    },
    // Only once the shop knows the shopper's market (D106): asked before it, the answer is the
    // default market's offers, thrown away a moment later when the market is known.
    { staleTime: 30_000, enabled: zoneCode != null },
  );
}
