"use client";

import { useSearchParams } from "next/navigation";
import {
  catalogListingHasActiveFilters,
  parseCatalogListingParams,
  type CatalogListingQuery,
  type CatalogListingSort,
} from "../types/catalogFacets";

/**
 * Listing filters from the address (?page, ?sort, ?minPrice …), read in the
 * browser so the listing page itself can be prerendered (static/ISR).
 *
 * The server renders one page of the plain listing (`serverPage`, from the
 * route). Its products are reused only when the address asks for exactly that
 * page with no sort and no filter at all.
 *
 * F54: this used to check only the minimum price and the sort, so after choosing a fragrance
 * family (or a maximum price, concentration, collection or note) the plain first page was handed
 * to the filtered listing as its data, fresh for 30 s: nothing was fetched and the grid kept the
 * whole collection under "Musk".
 */
export function useUrlListingQuery(
  serverPage: number,
  /**
   * The sort the server used when the address names none (collections). The view puts in the sort the
   * collection opens on, as another market's collection can open on another one.
   */
  serverSort?: CatalogListingSort,
): {
  listingQuery: CatalogListingQuery;
  useServerListing: boolean;
  /** O5: `?offer=<code>`: the product list of an offer without its own page. */
  offerCode: string | null;
} {
  const params = new URLSearchParams(useSearchParams()?.toString() ?? "");
  const listingQuery = parseCatalogListingParams(params);
  const offerCode = params.get("offer")?.trim() || null;
  // The server rendered the listing in its default order.
  const useServerListing =
    !offerCode &&
    !catalogListingHasActiveFilters(listingQuery) &&
    (!listingQuery.sort || listingQuery.sort === serverSort) &&
    listingQuery.page === serverPage;
  return { listingQuery, useServerListing, offerCode };
}

/** O5: the address parameters an offer's product list keeps on every filter, sort or page change. */
export function offerListKeep(offerCode: string | null | undefined): Record<string, string> | undefined {
  return offerCode ? { offer: offerCode } : undefined;
}

/**
 * O5: the shop's product listing, or the product list of an offer (`?offer=<code>`), for every
 * brand: which listing to load, the parameters it keeps, and whether the server's plain first
 * page may stand in (never for an offer).
 */
export function productsListingMode<T>(offerCode: string | null | undefined, initialListing: T | null | undefined) {
  return offerCode
    ? { source: { kind: "offer" as const, code: offerCode }, keep: offerListKeep(offerCode), initialListing: null }
    : { source: { kind: "products" as const }, keep: undefined, initialListing: initialListing ?? null };
}
