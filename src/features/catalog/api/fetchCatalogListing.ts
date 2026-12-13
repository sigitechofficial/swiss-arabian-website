import {
  CATALOG_PAGE_SIZE,
  catalogKeys,
  fetchCategoryProducts,
  fetchCollectionProducts,
  fetchOfferProducts,
  fetchProducts,
  type ProductListResult,
} from "../api/catalog.service";
import type { StorefrontContextInput } from "@/lib/storefront/context";
import type { CatalogListingFilters } from "../types/catalogFacets";

export type CatalogListingSource =
  | { kind: "products" }
  | { kind: "collection"; slug: string; fallbackToProducts?: boolean }
  | { kind: "category"; slug: string }
  /** O5: the product list of an offer without its own page (`/products?offer=<code>`). */
  | { kind: "offer"; code: string };

function requestListing(
  source: CatalogListingSource,
  zoneCode: string | null | undefined,
  options: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  if (source.kind === "products" || (source.kind === "collection" && source.fallbackToProducts)) {
    return fetchProducts(zoneCode, options, market);
  }
  if (source.kind === "collection") {
    return fetchCollectionProducts(source.slug, zoneCode, options, market);
  }
  if (source.kind === "offer") {
    return fetchOfferProducts(source.code, zoneCode, options, market);
  }
  return fetchCategoryProducts(source.slug, zoneCode, options, market);
}

/**
 * One page of a listing with the shopper's filters, sort and page, exactly as asked.
 *
 * F53: this used to probe the API for facets and remember the answer in a module-level flag. One
 * failed request (the backend restarting, a network blip) set the flag to "no facets" for the whole
 * website server process, and from then on every listing dropped every filter and sort for every
 * shopper ("Rose (1)" selected, 26 products shown) until the website restarted. The API has served
 * facets for a long time, so there is nothing to probe: a failed request is reported as a failure
 * (the listing shows its error with Retry), never answered with an unfiltered list.
 */
export async function fetchCatalogListing(
  source: CatalogListingSource,
  zoneCode: string | null | undefined,
  filters: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  return requestListing(
    source,
    zoneCode,
    {
      ...filters,
      page: Math.max(1, filters.page ?? 1),
      limit: CATALOG_PAGE_SIZE,
    },
    market,
  );
}

export function catalogListingQueryKey(
  source: CatalogListingSource,
  zoneCode: string | null | undefined,
  filters: CatalogListingFilters,
) {
  const slug = source.kind === "products" ? null : source.kind === "offer" ? source.code : source.slug;
  const kind =
    source.kind === "collection" && source.fallbackToProducts
      ? "products"
      : source.kind;
  return catalogKeys.listing(kind, slug, zoneCode, {
    ...filters,
    page: filters.page ?? 1,
    limit: CATALOG_PAGE_SIZE,
  });
}
