"use client";

import { useApiQuery } from "@/lib/api/queryHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { promotionKeys } from "../api/promotions.keys";
import { fetchOfferSpendProgress } from "../api/promotions.service";

/**
 * The server's spend-goal progress for the product on the page at this quantity, on top of the
 * shopper's bag (UAE-G448). Asked again when the bag's quote changes. No SKU, no request; and no
 * request before the page knows its market (UAE-G934: without it the backend refused the call, or
 * on the shared address priced it in another market).
 */
export function useOfferSpendProgress(sku: string | null | undefined, quantity: number, enabled = true) {
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode ?? null);
  const customerId = useAuthStore((state) => state.user?.id ?? null);
  const cartId = useCartStore((state) => state.cartId);
  const computedAt = useCartStore((state) => state.promotions?.computedAt ?? null);
  const line = sku?.trim() ?? "";
  const pieces = Math.max(1, Math.floor(quantity));
  return useApiQuery(
    promotionKeys.spendProgress(zoneCode, customerId, cartId, computedAt, line, pieces),
    () => fetchOfferSpendProgress({ sku: line, quantity: pieces, cartId, zoneCode: zoneCode ?? "" }),
    { enabled: enabled && line.length > 0 && Boolean(zoneCode), staleTime: 15_000 },
  );
}
