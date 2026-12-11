"use client";

import { useApiQuery } from "@/lib/api/queryHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { promotionKeys } from "../api/promotions.keys";
import { fetchPromotionDiscovery } from "../api/discovery.service";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";

export function usePromotionDiscovery(productIds: string[] = []) {
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode);
  const customerId = useAuthStore((state) => state.user?.id ?? null);
  // The page's language, not the document's: after a language switch the offers are asked for
  // again in the new language instead of an earlier answer staying in the cache (QA-97).
  const locale = useShopLocale();
  const key = [...new Set(productIds)].sort().join(",");
  return useApiQuery(
    promotionKeys.discovery(zoneCode ?? null, customerId, key, locale),
    () => fetchPromotionDiscovery(productIds, locale),
    { staleTime: 30_000 },
  );
}
