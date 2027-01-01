"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { useConsentFor } from "@/lib/consent/useConsent";
import { googleSelectItem, googleViewItemList, type GoogleList } from "./googleEvents";
import { productSlugFromHref } from "./useRecommendationTracking";

/** What a product list knows of each of its cards. */
export type ListedProduct = { sku?: string | null; title?: string | null; slug?: string | null };

const listItem = (product: ListedProduct) => ({ sku: product.sku, name: product.title });

/** The listed product whose page the clicked link opens; -1 for a click on anything else of the card. */
export function listIndexForClick(target: EventTarget | null, products: readonly ListedProduct[]): number {
  const link = target instanceof Element ? target.closest("a[href*='/products/']") : null;
  const slug = productSlugFromHref(link?.getAttribute("href"));
  return slug ? products.findIndex((product) => product.slug === slug) : -1;
}

/**
 * Google's "product list seen" and "product opened from it" for one list: a collection, category, the
 * shop page or search results. Each product is reported once per list, so a next page of results
 * (infinite scroll) adds only its own products. `list` null: the products on screen are not this
 * list's (yet). `visit` tells two fillings of the same list apart (the words searched for). Put the
 * answer on the element around the cards as `onClickCapture`.
 */
export function useProductListEvents(
  list: GoogleList | null,
  products: readonly ListedProduct[],
  visit = "",
): (event: MouseEvent<HTMLElement>) => void {
  const allowed = useConsentFor("analytics");
  const id = list?.id ?? null;
  const name = list?.name ?? null;
  const reported = useRef<{ key: string; skus: Set<string> } | null>(null);

  useEffect(() => {
    if (!allowed || !id) return;
    const key = `${id}|${visit}`;
    if (reported.current?.key !== key) reported.current = { key, skus: new Set() };
    const { skus } = reported.current;
    const fresh = products.flatMap((product, index) =>
      product.sku && !skus.has(product.sku) ? [{ item: listItem(product), index }] : [],
    );
    if (fresh.length === 0 || !googleViewItemList({ id, name }, fresh)) return;
    for (const { item } of fresh) if (item.sku) skus.add(item.sku);
  }, [allowed, id, name, visit, products]);

  return (event) => {
    if (!id) return;
    const index = listIndexForClick(event.target, products);
    if (index >= 0) googleSelectItem({ id, name }, listItem(products[index]), index);
  };
}
