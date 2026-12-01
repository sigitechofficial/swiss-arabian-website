"use client";

import { useSearchParams } from "next/navigation";
import {
  catalogListingHasActiveFilters,
  parseCatalogListingParams,
  type CatalogListingQuery,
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
export function useUrlListingQuery(serverPage: number): {
  listingQuery: CatalogListingQuery;
  useServerListing: boolean;
} {
  const listingQuery = parseCatalogListingParams(new URLSearchParams(useSearchParams()?.toString() ?? ""));
  const useServerListing =
    !catalogListingHasActiveFilters(listingQuery) &&
    !listingQuery.sort &&
    listingQuery.page === serverPage;
  return { listingQuery, useServerListing };
}
