"use client";

import { useMemo } from "react";
import { useQueries, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { productDisplayPrice, type DisplayPrice, type DisplayPriceInput } from "@/features/catalog/utils/displayPrice";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { promotionKeys } from "../api/promotions.keys";
import { fetchPromotionDiscovery } from "../api/discovery.service";
import { promoForProduct, type ProductPromo, type PromotionDiscovery } from "../types/discovery";

/**
 * Each product's automatic-discount price (contract C5) for THIS shopper, asked for by the product
 * itself: a price on any screen reads it without the screen fetching discovery for its list.
 *
 * The answer is per shopper (the server checks audience, first order, loyalty and usage limits), so
 * it is fetched in the browser and cached per market, customer, language and product, never put on
 * the cached product data.
 *
 * Every product asked for in one render pass goes in ONE discovery request (in chunks of the
 * endpoint's 48), and any discovery answer a list already fetched fills the same cache
 * (`primeProductPromoPrices`), so nothing is fetched twice once known.
 */
const DISCOVERY_MAX_PRODUCTS = 48;
const STALE_MS = 30_000;

type Waiter = { resolve: (promo: ProductPromo | null) => void; reject: (error: unknown) => void };
type ShopperContext = { zoneCode: string | null; customerId: string | null; locale: string; contextKey: string };
type Batch = { client: QueryClient; context: ShopperContext; waiters: Map<string, Waiter[]> };

const batches = new Map<string, Batch>();

function settle(batch: Batch, ids: string[], answer: Promise<PromotionDiscovery>) {
  answer.then(
    (discovery) => {
      for (const id of ids) {
        const promo = promoForProduct(discovery, id);
        for (const waiter of batch.waiters.get(id) ?? []) waiter.resolve(promo);
      }
    },
    (error: unknown) => {
      for (const id of ids) for (const waiter of batch.waiters.get(id) ?? []) waiter.reject(error);
    },
  );
}

/**
 * Discovery requests already on this screen for the same shopper, market and language (a list's
 * `usePromotionDiscovery` for its offer labels): fetched or fetching, for at most the endpoint's 48
 * products, so their answer holds every product in their key.
 */
function discoveryOnScreen(batch: Batch) {
  const { zoneCode, customerId, locale } = batch.context;
  return batch.client
    .getQueryCache()
    .findAll({ queryKey: [...promotionKeys.all, "discovery", zoneCode ?? "", customerId ?? "guest"] })
    .flatMap((query) => {
      const [, , , , productKey, keyLocale] = query.queryKey as readonly unknown[];
      if (keyLocale !== locale || typeof productKey !== "string" || !productKey) return [];
      if (query.state.status !== "success" && query.state.fetchStatus !== "fetching") return [];
      const ids = productKey.split(",");
      return ids.length <= DISCOVERY_MAX_PRODUCTS ? [{ queryKey: query.queryKey, ids }] : [];
    });
}

function flush(contextKey: string) {
  const batch = batches.get(contextKey);
  batches.delete(contextKey);
  if (!batch) return;
  const left = new Set(batch.waiters.keys());
  // First the answers a list on this screen already asked for (no second request for its products)…
  for (const found of discoveryOnScreen(batch)) {
    const covered = found.ids.filter((id) => left.has(id));
    if (!covered.length) continue;
    covered.forEach((id) => left.delete(id));
    settle(
      batch,
      covered,
      batch.client.fetchQuery({
        queryKey: found.queryKey,
        queryFn: () => fetchPromotionDiscovery(found.ids, batch.context.locale),
        staleTime: STALE_MS,
      }),
    );
  }
  // …then one request per 48 of the rest.
  const ids = [...left];
  for (let start = 0; start < ids.length; start += DISCOVERY_MAX_PRODUCTS) {
    const chunk = ids.slice(start, start + DISCOVERY_MAX_PRODUCTS);
    settle(batch, chunk, fetchPromotionDiscovery(chunk, batch.context.locale));
  }
}

/** One product's promo price, joined with the other products asked for in the same render pass. */
export function loadProductPromoPrice(client: QueryClient, context: ShopperContext, productId: string): Promise<ProductPromo | null> {
  return new Promise((resolve, reject) => {
    let batch = batches.get(context.contextKey);
    if (!batch) {
      batch = { client, context, waiters: new Map() };
      batches.set(context.contextKey, batch);
      // After the current render pass's effects: every price (and any list's discovery request) on
      // the screen has asked by then.
      setTimeout(() => flush(context.contextKey), 0);
    }
    const waiters = batch.waiters.get(productId) ?? [];
    waiters.push({ resolve, reject });
    batch.waiters.set(productId, waiters);
  });
}

function useShopperContext(): ShopperContext {
  const zoneCode = useUiStore((state) => state.catalogContext?.zoneCode) ?? null;
  const customerId = useAuthStore((state) => state.user?.id ?? null);
  const locale = useShopLocale();
  return { zoneCode, customerId, locale, contextKey: `${zoneCode ?? ""}|${customerId ?? "guest"}|${locale}` };
}

function promoQuery(client: QueryClient, context: ShopperContext, productId: string | null | undefined) {
  const id = productId?.trim() ?? "";
  return {
    queryKey: promotionKeys.promoPrice(context.zoneCode, context.customerId, context.locale, id),
    queryFn: () => loadProductPromoPrice(client, context, id),
    // Only once the shop knows the shopper's market: an answer for the default market could show
    // another market's offer price (the list price shows meanwhile).
    enabled: id.length > 0 && context.zoneCode != null,
    staleTime: STALE_MS,
  };
}

/**
 * A discovery answer for some products also answers their promo prices: fill the per-product cache
 * so a price on the same screen does not ask again.
 */
export function primeProductPromoPrices(
  client: QueryClient,
  context: { zoneCode: string | null; customerId: string | null; locale: string },
  productIds: string[],
  discovery: PromotionDiscovery,
) {
  // The ids the request carried: de-duplicated, then the endpoint's first 48 (as `fetchPromotionDiscovery`).
  const sent = [...new Set(productIds.map((value) => value.trim()).filter(Boolean))].slice(0, DISCOVERY_MAX_PRODUCTS);
  for (const id of sent) {
    const key = promotionKeys.promoPrice(context.zoneCode, context.customerId, context.locale, id);
    if (client.getQueryState(key)?.status === "success") continue;
    client.setQueryData(key, promoForProduct(discovery, id));
  }
}

/** The product's promo price for this shopper, or null (none, not known yet, or the request failed). */
export function useProductPromoPrice(productId: string | null | undefined): number | null {
  const client = useQueryClient();
  const context = useShopperContext();
  return useQuery(promoQuery(client, context, productId)).data?.price ?? null;
}

/** The price a product shows: list, markdown and automatic discount joined by the one rule. */
export function useProductDisplayPrice(
  product: (DisplayPriceInput & { id?: string | null }) | null | undefined,
): DisplayPrice | null {
  const client = useQueryClient();
  const context = useShopperContext();
  const promo = useQuery(promoQuery(client, context, product?.id)).data ?? null;
  return useMemo(() => productDisplayPrice(product, promo?.price, promo?.percent), [product, promo]);
}

/** The display prices of several products (a bundle or mood total), in the same order. */
export function useProductDisplayPrices(
  products: Array<(DisplayPriceInput & { id?: string | null }) | null | undefined>,
): Array<DisplayPrice | null> {
  const client = useQueryClient();
  const context = useShopperContext();
  const results = useQueries({ queries: products.map((product) => promoQuery(client, context, product?.id)) });
  return products.map((product, index) => productDisplayPrice(product, results[index]?.data?.price, results[index]?.data?.percent));
}
