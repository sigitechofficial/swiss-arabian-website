"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { productFromListingCard } from "@/features/catalog/api/catalog.service";
import { toCatalogProduct } from "@/features/catalog/utils/toCatalogProduct";
import { useHydrated } from "@/hooks/useHydrated";
import { readCurrencyCode } from "@/lib/format/money";
import { useUiStore } from "@/stores/useUiStore";
import { fetchEmptyBag } from "../api/promotions.service";
import type { EmptyBagProduct } from "../types/emptyBag";
import { readViewed } from "../utils/emptyBagMemory";

/**
 * An answer without the full card (a backend from before it was sent) as a listing card, so it goes
 * through the same reading; what it does not say stays empty. The API lists only what can be bought.
 */
function cardOf(product: EmptyBagProduct): unknown {
  if (product.card) return product.card;
  return {
    productId: product.productId,
    slug: product.slug,
    name: product.title,
    sku: product.sku,
    image: product.image,
    priceSummary: product.amount != null ? { price: product.amount, hasValidPrice: true } : null,
    isSellable: true,
    isVisible: true,
    inventorySummary: { hasAvailableInventory: true },
    fragranceFamilyCodes: product.fragranceFamilyCodes,
    rating: product.rating,
  };
}

/** `currency`: the market's, which the amounts are in; null when not known (no price shown). */
function asCatalog(product: EmptyBagProduct, currency: string | null): CatalogProduct | null {
  const listed = productFromListingCard(cardOf(product), currency);
  return listed && toCatalogProduct(listed);
}

/**
 * The shopper's recently viewed products (this browser's history, read after
 * hydration), without the product on screen. Shared by every brand; each draws
 * its own "Recently viewed" row. Nothing until there is history.
 */
export function useRecentlyViewedProducts(excludeProductId: string, limit = 4) {
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? "";
  // The amounts are in the selected market's currency (the API sends no code per product).
  const currency = readCurrencyCode(useUiStore((state) => state.catalogContext?.currencyCode));
  const hydrated = useHydrated();
  const ids = useMemo(
    () => (hydrated ? readViewed().filter((id) => id && id !== excludeProductId) : []),
    [hydrated, excludeProductId],
  );

  const query = useQuery({
    queryKey: ["pdp-recently-viewed", zoneCode, ids.join(",")],
    queryFn: () => fetchEmptyBag({ viewedProductIds: ids, scope: "viewed" }),
    enabled: Boolean(zoneCode) && ids.length > 0,
    retry: false,
  });

  const group = query.data?.groups.find((item) => item.id === "viewed");
  const products = (group?.products ?? [])
    .map((product) => asCatalog(product, currency))
    .filter((product): product is CatalogProduct => product != null && product.id !== excludeProductId)
    .slice(0, limit);

  return { products, heading: group?.heading || null };
}
