import { readCurrencyCode } from "@/lib/format/money";

export type StorefrontFacetOption = {
  code: string;
  label: string;
  count: number;
};

export type StorefrontCatalogFacets = {
  /** `currencyCode` null: the API named no currency for the range (callers use the market's). */
  price: { min: string; max: string; currencyCode: string | null } | null;
  concentration: StorefrontFacetOption[];
  houseCollection: StorefrontFacetOption[];
  featuredNote: StorefrontFacetOption[];
  fragranceFamily: StorefrontFacetOption[];
  /** Products under each market price-edit tier (all filters except price); empty on older APIs. */
  priceTiers?: { maxPrice: number; count: number }[];
  /** Each group's "All" count (every filter except that group's own); absent on older APIs. */
  allCounts?: { concentration: number; houseCollection: number; featuredNote: number; fragranceFamily: number };
};

function parseAllCounts(raw: unknown): StorefrontCatalogFacets["allCounts"] {
  if (!raw || typeof raw !== "object") return undefined;
  const row = raw as Record<string, unknown>;
  const read = (key: string) => {
    const value = row[key];
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  };
  const concentration = read("concentration");
  const houseCollection = read("houseCollection");
  const featuredNote = read("featuredNote");
  const fragranceFamily = read("fragranceFamily");
  if (concentration == null || houseCollection == null || featuredNote == null || fragranceFamily == null) return undefined;
  return { concentration, houseCollection, featuredNote, fragranceFamily };
}

function parsePriceTiers(raw: unknown): { maxPrice: number; count: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const row = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      return { maxPrice: Number(row.maxPrice), count: Math.max(0, Number(row.count) || 0) };
    })
    .filter((tier) => Number.isFinite(tier.maxPrice) && tier.maxPrice > 0);
}

/** `featured`: the shop's own order (the collection's order; the API's `sort_order`). */
export type CatalogListingSort = "featured" | "newest" | "price_asc" | "price_desc" | "bestselling";

/** Collections list the dearest products first unless the shopper picks another order. */
export const COLLECTION_DEFAULT_SORT: CatalogListingSort = "price_desc";

/** What a collection opens on: the order staff gave its products, else the highest price. */
export function collectionDefaultSort(
  collection: { opensInOwnOrder?: boolean } | null | undefined,
): CatalogListingSort {
  return collection?.opensInOwnOrder ? "featured" : COLLECTION_DEFAULT_SORT;
}

/**
 * The sort to write in the address: none when it is the listing's own default (a clean address,
 * and the server's prerendered page stays usable), and none for "Featured" on a listing whose
 * default is already the shop's own order.
 */
export function sortForAddress(
  sort: CatalogListingSort | undefined,
  defaultSort?: CatalogListingSort,
): CatalogListingSort | undefined {
  if (!sort || sort === defaultSort) return undefined;
  if (sort === "featured" && !defaultSort) return undefined;
  return sort;
}

export type CatalogListingQuery = {
  page: number;
  minPrice?: string;
  maxPrice?: string;
  concentration?: string;
  houseCollection?: string;
  featuredNote?: string;
  fragranceFamily?: string;
  sort?: CatalogListingSort;
};

export type CatalogListingFilters = CatalogListingQuery & {
  limit?: number;
  onlySellable?: boolean;
};

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function parseOptions(raw: unknown): StorefrontFacetOption[] {
  if (!Array.isArray(raw)) return [];
  const options: StorefrontFacetOption[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const code = typeof row.code === "string" ? row.code.trim() : "";
    if (!code) continue;
    const label =
      typeof row.label === "string" && row.label.trim()
        ? row.label.trim()
        : code;
    const count = Math.max(0, Number(row.count) || 0);
    options.push({ code, label, count });
  }
  return options;
}

function parsePriceRange(
  raw: unknown,
): StorefrontCatalogFacets["price"] {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const min = row.min == null ? "" : String(row.min).trim();
  const max = row.max == null ? "" : String(row.max).trim();
  if (!min || !max) return null;
  const currencyCode = readCurrencyCode(row.currencyCode);
  return { min, max, currencyCode };
}

/** `null` when the listing payload has no `facets` object (legacy API). */
export function parseCatalogFacets(raw: unknown): StorefrontCatalogFacets | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (
    !("price" in row) &&
    !("concentration" in row) &&
    !("houseCollection" in row) &&
    !("featuredNote" in row) &&
    !("fragranceFamily" in row)
  ) {
    return null;
  }
  return {
    price: parsePriceRange(row.price),
    concentration: parseOptions(row.concentration),
    houseCollection: parseOptions(row.houseCollection),
    featuredNote: parseOptions(row.featuredNote),
    fragranceFamily: parseOptions(row.fragranceFamily),
    priceTiers: parsePriceTiers(row.priceTiers),
    allCounts: parseAllCounts(row.allCounts),
  };
}

const LISTING_SORTS = new Set<CatalogListingSort>([
  "featured",
  "newest",
  "price_asc",
  "price_desc",
]);

export function parseCatalogListingSort(
  raw: string | undefined,
): CatalogListingSort | undefined {
  if (!raw) return undefined;
  return LISTING_SORTS.has(raw as CatalogListingSort)
    ? (raw as CatalogListingSort)
    : undefined;
}

export function parseCatalogListingParams(
  params: Record<string, string | string[] | undefined> | URLSearchParams,
): CatalogListingQuery {
  const get =
    params instanceof URLSearchParams
      ? (key: string) => params.get(key) ?? ""
      : (key: string) => one(params[key]);

  const page = Math.max(1, Number.parseInt(get("page"), 10) || 1);
  const minPrice = get("minPrice").trim();
  const maxPrice = get("maxPrice").trim();
  const concentration = get("concentration").trim();
  const houseCollection = get("houseCollection").trim();
  const featuredNote = get("featuredNote").trim();
  const fragranceFamily = get("fragranceFamily").trim();
  const sort = parseCatalogListingSort(get("sort").trim());

  return {
    page,
    ...(minPrice ? { minPrice } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(concentration ? { concentration } : {}),
    ...(houseCollection ? { houseCollection } : {}),
    ...(featuredNote ? { featuredNote } : {}),
    ...(fragranceFamily ? { fragranceFamily } : {}),
    ...(sort ? { sort } : {}),
  };
}

export function catalogListingHasActiveFilters(query: CatalogListingQuery): boolean {
  return Boolean(
    query.minPrice ||
      query.maxPrice ||
      query.concentration ||
      query.houseCollection ||
      query.featuredNote ||
      query.fragranceFamily,
  );
}

export function catalogListingHref(
  pathname: string,
  query: CatalogListingQuery,
  page = query.page,
): string {
  const params = new URLSearchParams();
  if (query.minPrice) params.set("minPrice", query.minPrice);
  if (query.maxPrice) params.set("maxPrice", query.maxPrice);
  if (query.concentration) params.set("concentration", query.concentration);
  if (query.houseCollection) params.set("houseCollection", query.houseCollection);
  if (query.featuredNote) params.set("featuredNote", query.featuredNote);
  if (query.fragranceFamily) params.set("fragranceFamily", query.fragranceFamily);
  if (query.sort) params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function catalogListingCacheKey(filters: CatalogListingFilters) {
  return [
    filters.page ?? 1,
    filters.limit ?? 24,
    filters.minPrice ?? "",
    filters.maxPrice ?? "",
    filters.concentration ?? "",
    filters.houseCollection ?? "",
    filters.featuredNote ?? "",
    filters.fragranceFamily ?? "",
    filters.sort ?? "",
    filters.onlySellable ? "sellable" : "all",
  ] as const;
}

export function applyCatalogListingParams(
  qs: URLSearchParams,
  options: CatalogListingFilters,
) {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, options.limit ?? 24);
  qs.set("page", String(page));
  qs.set("limit", String(limit));
  if (options.onlySellable) qs.set("onlySellable", "true");
  if (options.minPrice) qs.set("minPrice", options.minPrice);
  if (options.maxPrice) qs.set("maxPrice", options.maxPrice);
  if (options.concentration) qs.set("concentration", options.concentration);
  if (options.houseCollection) qs.set("houseCollection", options.houseCollection);
  if (options.featuredNote) qs.set("featuredNote", options.featuredNote);
  if (options.fragranceFamily) qs.set("fragranceFamily", options.fragranceFamily);
  // "Featured" is the API's own order of the list (`sort_order`).
  if (options.sort) qs.set("sort", options.sort === "featured" ? "sort_order" : options.sort);
}
