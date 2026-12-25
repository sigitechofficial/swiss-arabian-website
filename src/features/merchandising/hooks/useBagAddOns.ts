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
import type { BagAddOnsPlacement, BagAddOnsView, RailSource } from "../types/merch";
import { merchCardToSummary } from "../utils/merchCardToSummary";
import { useBagAddOnsShownOn } from "@/features/markets/hooks/useBagAddOnsShownOn";
import { useQuickAddPicks } from "./useQuickAddPicks";

/** A "Don't miss this" card and the rail it came from (QA-70). */
export type BagAddOnProduct = CatalogProduct & { railSource: RailSource };

/** One of the market's own rows under the rail: its title (written in the admin) and its cards. */
export type BagAddOnsSection = { id: string; title: string; products: BagAddOnProduct[] };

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
 *
 * `excludeQuickAdd` (the bag page, where the offer quick-add list shows too): the rail leaves out
 * that list's products, so a shopper sees one product in one list. The server leaves them out and
 * refills the rail; the first request waits for the bag's offers (fail open, `useQuickAddPicks`).
 * `placement`: the page asking. The market can switch the rail off on the bag page or at checkout
 * (same admin card), and that page then gets no products.
 * `sections`: the market's own rows under the rail (same admin card), only those with a card to show.
 * `loading`: the first answer is not in yet (the page keeps the rail's place, unless the market
 * switched the rail off there).
 */
export function useBagAddOnsState({
  placement,
  enabled = true,
  excludeQuickAdd = false,
}: { placement: BagAddOnsPlacement; enabled?: boolean; excludeQuickAdd?: boolean }): {
  products: BagAddOnProduct[];
  sections: BagAddOnsSection[];
  loading: boolean;
} {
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
  const quickAdd = useQuickAddPicks();
  const excluded = excludeQuickAdd ? quickAdd.ids : NO_IDS;
  const excludedKey = excluded.join(",");

  const productIds = useMemo(
    () => [...new Set(lines.map((l) => l.productId).filter((id): id is string => Boolean(id)))].sort(),
    [lines],
  );
  const idsKey = productIds.join(",");
  const active = enabled && Boolean(zoneCode) && lines.length > 0;
  const shownHere = useBagAddOnsShownOn(placement);
  const ready = !excludeQuickAdd || quickAdd.settled;

  const query = useApiQuery(
    merchKeys.bagAddOns(zoneCode, currencyCode, languageCode, idsKey, subtotal, remaining, excludedKey, placement),
    () =>
      fetchBagAddOns({
        placement,
        productIds,
        excludeProductIds: excluded,
        bagSubtotal: subtotal,
        freeDeliveryRemaining: remaining,
      }),
    {
      enabled: active && ready,
      staleTime: 60_000,
      placeholderData: keepPreviousData,
    },
  );

  const shownElsewhere = excludeQuickAdd ? quickAdd.shownIds : NO_ID_SET;
  const { products, sections } = useMemo(() => {
    const inBagIds = new Set(productIds);
    const inBagSlugs = new Set(lines.map((l) => l.slug).filter(Boolean));
    const inBagSkus = new Set(lines.map((l) => l.variantId).filter(Boolean));
    const fallbackCurrency = firstCurrencyCode(query.data?.context.currencyCode, currencyCode);
    const toShow = (cards: BagAddOnsView["products"]) => {
      const out: BagAddOnProduct[] = [];
      for (const card of cards) {
        if (inBagIds.has(card.productId) || shownElsewhere.has(card.productId)) continue;
        if (card.sku && inBagSkus.has(card.sku)) continue;
        if (card.variantId && inBagSkus.has(card.variantId)) continue;
        const summary = merchCardToSummary(card, fallbackCurrency);
        if (!summary || !summary.isSellable || inBagSlugs.has(summary.slug)) continue;
        out.push({ ...toCatalogProduct(summary), railSource: card.railSource });
      }
      return out;
    };
    return {
      products: toShow(query.data?.products ?? []),
      sections: (query.data?.sections ?? [])
        .map((section) => ({ id: section.id, title: section.title, products: toShow(section.products) }))
        .filter((section) => section.products.length > 0),
    };
  }, [currencyCode, lines, productIds, query.data, shownElsewhere]);

  return { products, sections, loading: active && shownHere && query.data === undefined && (!ready || query.isFetching) };
}

const NO_IDS: string[] = [];
const NO_ID_SET: ReadonlySet<string> = new Set();

/** The rail's cards (checkout: no other list to leave out). See `useBagAddOnsState`. */
export function useBagAddOns(options: Parameters<typeof useBagAddOnsState>[0]): BagAddOnProduct[] {
  return useBagAddOnsState(options).products;
}
