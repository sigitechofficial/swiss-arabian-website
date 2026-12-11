"use client";

import { useMemo } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { useApiQuery } from "@/lib/api/queryHooks";
import { firstCurrencyCode } from "@/lib/format/money";
import { toCatalogProduct } from "@/features/catalog/utils/toCatalogProduct";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { useApplicablePromotions } from "@/features/promotions/hooks/useApplicablePromotions";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { merchKeys } from "../api/merch.keys";
import { fetchBagAddOns } from "../api/merch.service";
import type { RailSource } from "../types/merch";
import { merchCardToSummary } from "../utils/merchCardToSummary";

/** A "Don't miss this" card and the rail it came from (QA-70). */
export type BagAddOnProduct = CatalogProduct & { railSource: RailSource };

/** The rail source of a product shown by `useBagAddOns`, else null (any other product). */
export function railSourceOf(product: CatalogProduct): RailSource | null {
  const source = (product as Partial<BagAddOnProduct>).railSource;
  return source === "pinned" || source === "together" || source === "addon" ? source : null;
}

/**
 * The bag and checkout "Don't miss this" rail for the current market's bag (QA-70), both brands:
 * the market's pinned picks, products bought together with the bag's, and small best sellers under
 * the market's add-on cap (settings: admin → Markets → Bag & checkout add-ons).
 *
 * Asks again whenever the bag's products, its subtotal or its free-delivery gap change. A product
 * that lands in the bag leaves the rail at once (before the new answer), so adding a card removes it.
 */
export function useBagAddOns({ enabled = true }: { enabled?: boolean } = {}): BagAddOnProduct[] {
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode);
  const currencyCode = useUiStore((s) => s.catalogContext?.currencyCode);
  const languageCode = useUiStore((s) => s.catalogContext?.languageCode);
  const lines = useCartStore((s) => s.lines);
  const subtotal = useCartStore((s) => s.subtotal());
  const freeDelivery = useApplicablePromotions().data?.freeDelivery;
  const remaining =
    freeDelivery?.state === "IN_PROGRESS" && freeDelivery.remaining != null
      ? String(freeDelivery.remaining)
      : null;

  const productIds = useMemo(
    () => [...new Set(lines.map((l) => l.productId).filter((id): id is string => Boolean(id)))].sort(),
    [lines],
  );
  const idsKey = productIds.join(",");

  const query = useApiQuery(
    merchKeys.bagAddOns(zoneCode, currencyCode, languageCode, idsKey, subtotal, remaining),
    () => fetchBagAddOns({ productIds, bagSubtotal: subtotal, freeDeliveryRemaining: remaining }),
    {
      enabled: enabled && Boolean(zoneCode) && lines.length > 0,
      staleTime: 60_000,
      placeholderData: keepPreviousData,
    },
  );

  return useMemo(() => {
    const inBagIds = new Set(productIds);
    const inBagSlugs = new Set(lines.map((l) => l.slug).filter(Boolean));
    const inBagSkus = new Set(lines.map((l) => l.variantId).filter(Boolean));
    const fallbackCurrency = firstCurrencyCode(query.data?.context.currencyCode, currencyCode);
    const out: BagAddOnProduct[] = [];
    for (const card of query.data?.products ?? []) {
      if (inBagIds.has(card.productId)) continue;
      if (card.sku && inBagSkus.has(card.sku)) continue;
      if (card.variantId && inBagSkus.has(card.variantId)) continue;
      const summary = merchCardToSummary(card, fallbackCurrency);
      if (!summary || !summary.isSellable || inBagSlugs.has(summary.slug)) continue;
      out.push({ ...toCatalogProduct(summary), railSource: card.railSource });
    }
    return out;
  }, [currencyCode, lines, productIds, query.data]);
}
