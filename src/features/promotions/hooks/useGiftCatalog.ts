"use client";

import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { catalogKeys, fetchCatalogSearch } from "@/features/catalog/api/catalog.service";
import { productPrice } from "@/features/catalog/utils/productPrice";
import { useUiStore } from "@/stores/useUiStore";
import type { PromotionGiftLine } from "../types/promotions";

export type GiftCatalogHit = {
  title: string;
  imageUrl: string | null;
  sku: string | null;
  /** The gift's own product page (its catalog slug); null when it has none. */
  slug: string | null;
  price: number | null;
  /** The catalog price's currency; null when not known (`price` is then null too). */
  currency: string | null;
};

/** Exact SKU, then the last token of a source id such as shopify:…:803. */
export function matchGiftProduct(
  products: {
    title: string;
    imageUrl?: string | null;
    imageUrls?: string[];
    sku?: string | null;
    slug?: string | null;
    price?: number | null;
    currency?: string | null;
  }[],
  giftSku: string,
): GiftCatalogHit | null {
  const exact = products.find((product) => product.sku === giftSku);
  const tail = giftSku.split(":").filter(Boolean).pop() ?? "";
  const byTail =
    !exact && tail && tail !== giftSku
      ? products.find((product) => product.sku === tail)
      : undefined;
  const product = exact ?? byTail;
  if (!product?.title?.trim()) return null;
  const money = productPrice({ price: product.price ?? null, currency: product.currency ?? null });
  return {
    title: product.title.trim(),
    imageUrl: product.imageUrl ?? product.imageUrls?.[0] ?? null,
    sku: product.sku ?? null,
    slug: product.slug?.trim() || null,
    price: money?.amount ?? null,
    currency: money?.currency ?? null,
  };
}

/**
 * Each gift's name, picture and usual price, by SKU. The bag answer describes its gifts (name,
 * picture, price: owner, Azure dev 2026-12-18, a gift shown as its code); a gift it did not
 * describe (an older answer, a checkout or order page) is looked up in the shop's search.
 */
export function useGiftCatalogMap(
  lines: Array<Pick<PromotionGiftLine, "sku" | "name" | "imageUrl" | "price"> | string>,
  currency: string | null = null,
): Map<string, GiftCatalogHit> {
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode);
  const described = new Map<string, GiftCatalogHit>();
  const asked: string[] = [];
  for (const line of lines) {
    const sku = (typeof line === "string" ? line : line.sku).trim();
    if (!sku) continue;
    if (typeof line !== "string" && line.name?.trim()) {
      described.set(sku, {
        title: line.name.trim(),
        imageUrl: line.imageUrl ?? null,
        sku,
        slug: null,
        price: line.price ?? null,
        currency: line.price != null ? currency : null,
      });
    } else asked.push(sku);
  }
  const skuKey = asked.filter((sku) => !described.has(sku)).join("|");
  const unique = useMemo(
    () => [...new Set(skuKey.split("|").filter(Boolean))],
    [skuKey],
  );

  const results = useQueries({
    queries: unique.map((sku) => ({
      queryKey: [...catalogKeys.search(sku, zoneCode, 1, 5, "newest"), "gift-display"],
      queryFn: () => lookupGiftProduct(zoneCode, sku),
      staleTime: 5 * 60 * 1000,
    })),
  });

  const map = new Map<string, GiftCatalogHit>(described);
  unique.forEach((sku, index) => {
    const hit = results[index]?.data;
    if (hit) map.set(sku, hit);
  });
  return map;
}

async function lookupGiftProduct(
  zoneCode: string | null | undefined,
  sku: string,
): Promise<GiftCatalogHit | null> {
  const first = await fetchCatalogSearch(zoneCode, {
    q: sku,
    limit: 5,
    onlySellable: false,
  });
  const exact = matchGiftProduct(first.products, sku);
  if (exact) return exact;
  const tail = sku.split(":").filter(Boolean).pop();
  if (!tail || tail === sku) return null;
  const second = await fetchCatalogSearch(zoneCode, {
    q: tail,
    limit: 5,
    onlySellable: false,
  });
  return matchGiftProduct(second.products, sku) ?? matchGiftProduct(second.products, tail);
}
