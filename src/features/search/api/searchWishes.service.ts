import { apiDelete, apiGet, apiPost } from "@/lib/api/apiClient";
import type { StoreSchema } from "@/lib/api/storeApi";
import { storefrontContextQuery, type StorefrontContextInput } from "@/lib/storefront/context";

/*
 * "Tell me when you have it" (SEARCH-MKT): a shopper's wish for a search that found nothing. The
 * words go out in the body of `saveSearchWish` only: never in a query key, an event or an error.
 */
const BASE = "/storefront/search/wishes";

export type SearchWishStatus = StoreSchema<"SearchWishAskedDto">["status"];

export type SearchWishView = StoreSchema<"SearchWishDto">;

export const searchWishKeys = {
  offered: (zoneCode: string, salesChannelCode: string) =>
    ["search-wishes", "offered", zoneCode, salesChannelCode] as const,
};

function inMarket(path: string, market: StorefrontContextInput | null): string {
  const query = storefrontContextQuery(market ?? {});
  return query ? `${path}?${query}` : path;
}

export function getSearchWishesOffered(market: StorefrontContextInput | null): Promise<{ offered: boolean }> {
  return apiGet<{ offered: boolean }>(inMarket(`${BASE}/offered`, market), { skipAuth: true });
}

export function saveSearchWish(
  words: string,
  market: StorefrontContextInput | null,
): Promise<{ status: SearchWishStatus }> {
  return apiPost<{ status: SearchWishStatus }>(inMarket(BASE, market), { words });
}

export function listSearchWishes(): Promise<{ items: SearchWishView[] }> {
  return apiGet<{ items: SearchWishView[] }>(BASE);
}

export function cancelSearchWish(id: string): Promise<{ ok: boolean }> {
  return apiDelete<{ ok: boolean }>(`${BASE}/${encodeURIComponent(id)}`);
}

/** The link of a "we have it" email: its signed token names the one wish, no sign-in needed. */
export function stopSearchWishByToken(token: string): Promise<{ ok: boolean }> {
  return apiPost<{ ok: boolean }>(`${BASE}/stop`, { token });
}
