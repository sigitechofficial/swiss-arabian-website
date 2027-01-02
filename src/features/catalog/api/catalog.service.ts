import {
  parseSearchCompletions,
  parseSearchReading,
  type SearchCompletion,
  type SearchReading,
} from "@/features/search/api/searchReading";
import { readFragranceFamilyCodes } from "../utils/fragranceFamilyCodes";
import type { ProductSeoPackage } from "@/lib/seo/productSeo";
import type { SeoFaqContent } from "@/features/seo-faq/seoFaq";
import type { CollectionSeoContent } from "@/features/seo-footer/collectionSeoTextView";
import type { StorefrontMetafield } from "../types/storefrontMetafields";
import { apiGet, shopperGet } from "@/lib/api/apiClient";
import { productBadgeFromApi } from "../constants/productBadges";
import { ApiClientError } from "@/lib/api/apiError";
import {
  storefrontContextQuery,
  type StorefrontContextInput,
} from "@/lib/storefront/context";
import type {
  ProductCollectionRef,
  ProductDetail,
  ProductSummary,
} from "../types/product";
import {
  applyCatalogListingParams,
  catalogListingCacheKey,
  parseCatalogFacets,
  type CatalogListingFilters,
  type StorefrontCatalogFacets,
} from "../types/catalogFacets";
import { pickPdpMetafields } from "../utils/pdpMetafields";
import { readStorefrontMetafields } from "../utils/storefrontMetafields";
import { pickPrVideo } from "../utils/pdpPrVideo";
import { parsePdpReviews } from "../utils/pdpReviews";
import { parseProductSets } from "../utils/pdpBundles";
import { parseShippingPromise } from "../utils/pdpShipping";
import { stripHtml } from "../utils/stripHtml";
import { resolveCatalogImageUrl } from "../utils/resolveCatalogImageUrl";
import { parseMoney } from "@/lib/format/money";
import { readFewLeft } from "../utils/fewLeft";
import { readInStock } from "../utils/inStock";
import {
  readMarkdown,
  readSellingMoney,
} from "@/features/catalog/utils/priceSummary";

export const CATALOG_PAGE_SIZE = 24;

export type CatalogPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductListResult = {
  products: ProductSummary[];
  pagination: CatalogPagination;
  /** Present once the listing API ships `data.facets`. */
  facets: StorefrontCatalogFacets | null;
  /** O5: an offer's product list: the offer's own words for the page header. */
  offer?: OfferListHeader | null;
  /** O5: the offer is over, not offered here, or names no product here (the API's 404). */
  offerEnded?: boolean;
  /** O5: why the offer's products cannot be listed (the page explains it); null when they can. */
  offerUnavailable?: OfferUnavailable | null;
  /** A search: how the shop read it (corrected words, partial matches, what it names). */
  search?: SearchReading | null;
};

/** O5: what the product list of an offer says about the offer (the server's words, page language). */
export type OfferListHeader = {
  campaignCode: string;
  publicTitle: string;
  shortMessage: string;
  badge: string;
  endsAt: string | null;
};

export const catalogKeys = {
  all: ["catalog"] as const,
  list: (zoneCode?: string | null, page = 1, limit = CATALOG_PAGE_SIZE) =>
    [...catalogKeys.all, "list", zoneCode ?? "default", page, limit] as const,
  detail: (slug: string, zoneCode?: string | null) =>
    [...catalogKeys.all, "detail", slug, zoneCode ?? "default"] as const,
  collections: (zoneCode?: string | null) =>
    [...catalogKeys.all, "collections", zoneCode ?? "default"] as const,
  collection: (slug: string, zoneCode?: string | null) =>
    [...catalogKeys.all, "collection", slug, zoneCode ?? "default"] as const,
  category: (slug: string, zoneCode?: string | null) =>
    [...catalogKeys.all, "category", slug, zoneCode ?? "default"] as const,
  categoryProducts: (
    slug: string,
    zoneCode?: string | null,
    page = 1,
    limit = CATALOG_PAGE_SIZE,
    filters?: CatalogListingFilters,
  ) =>
    [
      ...catalogKeys.all,
      "category-products",
      slug,
      zoneCode ?? "default",
      ...(filters
        ? catalogListingCacheKey(filters)
        : ([page, limit, "all"] as const)),
    ] as const,
  listing: (
    kind: "products" | "collection" | "category" | "offer",
    slug: string | null,
    zoneCode: string | null | undefined,
    filters: CatalogListingFilters,
  ) =>
    [
      ...catalogKeys.all,
      "listing",
      kind,
      slug ?? "",
      zoneCode ?? "default",
      ...catalogListingCacheKey(filters),
    ] as const,
  suggest: (q: string, zoneCode?: string | null, limit = 6) =>
    [...catalogKeys.all, "suggest", q, zoneCode ?? "default", limit] as const,
  search: (
    q: string,
    zoneCode?: string | null,
    page = 1,
    limit = 20,
    sort: string = DEFAULT_SEARCH_SORT,
  ) =>
    [
      ...catalogKeys.all,
      "search",
      q,
      zoneCode ?? "default",
      page,
      limit,
      sort,
    ] as const,
  scentGroup: (productId: string, zoneCode?: string | null) =>
    [
      ...catalogKeys.all,
      "scent-group",
      productId,
      zoneCode ?? "default",
    ] as const,
  collectionProducts: (
    slug: string,
    zoneCode?: string | null,
    page = 1,
    limit = CATALOG_PAGE_SIZE,
    onlySellable?: boolean,
    filters?: CatalogListingFilters,
  ) =>
    [
      ...catalogKeys.all,
      "collection-products",
      slug,
      zoneCode ?? "default",
      ...(filters
        ? catalogListingCacheKey(filters)
        : ([page, limit, onlySellable ? "sellable" : "all"] as const)),
    ] as const,
};

type ApiPriceSummary = {
  price: number | string | null;
  /** Full price before a markdown, when the market has one. */
  compareAtPrice?: number | string | null;
  /** The markdown the server decided: was-price and whole percentage off (UAE-G450). */
  markdown?: { compareAtPrice: string; percentOff: number } | null;
  currencyCode?: string | null;
  hasValidPrice?: boolean;
};

type ApiInventorySummary = {
  availableQty?: number | string | null;
  hasAvailableInventory?: boolean;
  /** Set only when the market shows "Only N left" for this exact stock (UAE-G103). */
  fewLeft?: number | null;
};

type ApiProductImage = {
  url?: string | null;
  altText?: string | null;
  sortOrder?: number | null;
  mediaType?: string | null;
};

type ApiCatalogProduct = {
  productId: string;
  variantId: string;
  sku?: string | null;
  slug: string;
  name: string;
  shortDescription?: string | null;
  description?: string | null;
  image?: string | null;
  images?: ApiProductImage[] | null;
  /** The bottle's colour as set in the admin (a "#rrggbb" hex); null when not set. */
  bottleColor?: string | null;
  priceSummary?: ApiPriceSummary | null;
  inventorySummary?: ApiInventorySummary | null;
  isVisible?: boolean;
  isSellable?: boolean;
  sellabilityStatus?: string | null;
  blockReasons?: string[] | null;
  tags?: string[] | null;
  /** UAE-G645: the card's badge from the market's rules (NEW, BEST_SELLER) or null. */
  merchBadge?: string | null;
  /** The market's stars for the card; null = none. Older backends omit it. */
  rating?: { average: number; count: number } | null;
  concentration?: string | null;
  houseCollection?: string | null;
  featuredNote?: string | null;
  fragranceFamilyCodes?: string[] | null;
  targetGender?: "MEN" | "WOMEN" | "UNISEX" | null;
  tileColor?: string | null;
  /** The bottle's type and size as the shop writes it ("EDP - 75ML"). Older backends omit it. */
  formatLabel?: string | null;
  scentGroupCode?: string | null;
};

type ApiProductDetailVariant = {
  variantId: string;
  sku?: string | null;
  variantName?: string | null;
  isDefault?: boolean;
  isVisible?: boolean;
  isSellable?: boolean;
  sellabilityStatus?: string | null;
  priceSummary?: ApiPriceSummary | null;
  inventorySummary?: ApiInventorySummary | null;
  blockReasons?: string[] | null;
};

export type ApiProductDetailData = {
  product: {
    productId: string;
    productCode?: string | null;
    slug: string;
    name: string;
    shortDescription?: string | null;
    description?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    brandCode?: string | null;
    brandName?: string | null;
    tileColor?: string | null;
    /** The product's own page design (Shopify's theme template); null = the market's choice. */
    pageTemplate?: string | null;
    /** The card's family codes (the PLP fragranceFamily filter's codes). */
    fragranceFamilyCodes?: string[] | null;
    pdpMetafields?: Record<string, unknown> | null;
    /** Typed website-visible fields (plan 11.3); older backends leave it out. */
    metafields?: unknown;
    prVideo?: { url?: string | null; name?: string | null } | null;
  };
  pdpMetafields?: Record<string, unknown> | null;
  metafields?: unknown;
  prVideo?: { url?: string | null; name?: string | null } | null;
  variants?: ApiProductDetailVariant[] | null;
  media?: ApiProductImage[] | null;
  collections?: Array<{
    collectionId?: string;
    code?: string;
    name: string;
    slug: string;
    isFeatured?: boolean;
  }> | null;
  /** The product's own collection in this market, chosen by the API (UAE-G183). */
  rangeCollection?: { slug: string; name: string } | null;
  priceSummary?: ApiPriceSummary | null;
  inventorySummary?: ApiInventorySummary | null;
  isVisible?: boolean;
  isSellable?: boolean;
  blockReasons?: string[] | null;
  shippingPromise?: unknown;
  codAllowed?: boolean;
  /** The product's SKUs the market takes no returns of. Older backends omit it. */
  nonReturnableSkus?: string[];
  reviews?: unknown;
  /** Pre-packed set contents and value per set variant (UAE-G81); see `parseProductSets`. */
  bundles?: unknown;
  context?: ApiResponseMarket | null;
};

/** The market a catalogue response was answered for (`context` on every storefront catalogue response). */
type ApiResponseMarket = { currencyCode?: string | null };

type ApiProductListData = {
  products: ApiCatalogProduct[];
  context?: ApiResponseMarket | null;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  facets?: unknown;
  search?: unknown;
};

/** The server's markdown (UAE-G450) and its was-price, as the product carries them. */
function markdownFields(summary: ApiPriceSummary | null | undefined) {
  const markdown = readMarkdown(summary);
  return { markdown, compareAtPrice: markdown?.compareAtPrice ?? null };
}

function tileColorKey(value: string | null | undefined): string | null {
  const key = value?.trim().toLowerCase();
  return key ? key : null;
}

function mapGalleryUrls(
  images: ApiProductImage[] | null | undefined,
  primary?: string | null,
): string[] {
  const fromGallery = (images ?? [])
    .filter((img) => {
      const type = img.mediaType?.trim().toUpperCase();
      return !type || type === "IMAGE";
    })
    // Kept in the backend's order: the market's gallery (else the brand's), main photo first,
    // then by position. Sorting again by position alone put the photo marked "primary" in the
    // admin back behind the others on the product page, while the collection tiles showed it.
    .map((img) => resolveCatalogImageUrl(img.url))
    .filter((url): url is string => Boolean(url));

  const primaryUrl = resolveCatalogImageUrl(primary);
  const ordered = primaryUrl
    ? [primaryUrl, ...fromGallery.filter((url) => url !== primaryUrl)]
    : fromGallery;

  return [...new Set(ordered)];
}

/**
 * `marketCurrency`: the response's market currency, for a product whose price summary has none.
 * A price is never shown in a currency the API did not name (see `readSellingMoney`).
 */
function mapProduct(
  raw: ApiCatalogProduct,
  marketCurrency?: string | null,
): ProductDetail {
  // Same price rule as the backend's cart and checkout: no valid flag, no price.
  const { price, currency } = readSellingMoney(
    raw.priceSummary,
    marketCurrency,
  );
  const availableQty = parseMoney(raw.inventorySummary?.availableQty);
  const sellabilityStatus = raw.sellabilityStatus ?? undefined;
  const inStock = readInStock(raw.inventorySummary);
  const imageUrls = mapGalleryUrls(raw.images, raw.image);
  const descriptionPlain =
    stripHtml(raw.description) ||
    stripHtml(raw.shortDescription) ||
    // No description: nothing (the Story tab hides), never a placeholder (UAE-G714).
    "";

  return {
    id: raw.productId,
    slug: raw.slug,
    title: raw.name,
    // A shopper-facing line: never the SKU (UAE-G847: search suggestions and cards showed codes).
    subtitle: stripHtml(raw.shortDescription) || undefined,
    description: descriptionPlain,
    price,
    currency,
    imageUrl: imageUrls[0] ?? null,
    imageUrls,
    sku: raw.sku ?? undefined,
    variantId: raw.variantId,
    isSellable: Boolean(raw.isSellable) && price != null,
    isVisible: Boolean(raw.isVisible),
    sellabilityStatus,
    inStock,
    availableQty: availableQty ?? undefined,
    fewLeft: readFewLeft(raw.inventorySummary),
    blockReasons: raw.blockReasons ?? undefined,
    tags: Array.isArray(raw.tags) ? raw.tags : undefined,
    merchBadge: productBadgeFromApi(raw.merchBadge),
    rating: raw.rating ?? null,
    tileColor: tileColorKey(raw.tileColor),
    bottleColor: /^#[0-9a-f]{6}$/i.test(raw.bottleColor ?? "") ? raw.bottleColor! : null,
    targetGender: raw.targetGender ?? null,
    formatLabel: raw.formatLabel?.trim() || null,
    scentGroupCode: raw.scentGroupCode?.trim() || null,
    ...markdownFields(raw.priceSummary),
    ...mapListingFacetFields(raw),
  };
}

/**
 * A listing card that arrives in another answer than a listing ("Recently viewed"): the same reading
 * as every listing, so its product card is the same card. Null when it is not a product card.
 */
export function productFromListingCard(
  card: unknown,
  marketCurrency?: string | null,
): ProductSummary | null {
  if (!card || typeof card !== "object" || Array.isArray(card)) return null;
  const raw = card as ApiCatalogProduct;
  if (!raw.productId || !raw.slug || !raw.name) return null;
  return mapProduct(raw, marketCurrency);
}

function mapListingFacetFields(
  raw: ApiCatalogProduct,
): Pick<
  ProductSummary,
  "concentration" | "houseCollection" | "featuredNote" | "fragranceFamilyCodes"
> {
  const fields: Pick<
    ProductSummary,
    | "concentration"
    | "houseCollection"
    | "featuredNote"
    | "fragranceFamilyCodes"
  > = {};
  if ("concentration" in raw) {
    fields.concentration = readConcentration(raw.concentration);
  }
  if ("houseCollection" in raw) {
    const code = raw.houseCollection?.trim().toLowerCase() || null;
    fields.houseCollection = code;
  }
  if ("featuredNote" in raw) {
    const code = raw.featuredNote?.trim().toLowerCase() || null;
    fields.featuredNote = code;
  }
  const familyCodes = readFragranceFamilyCodes(raw.fragranceFamilyCodes);
  if (familyCodes) fields.fragranceFamilyCodes = familyCodes;
  return fields;
}

function pickDefaultVariant(
  variants: ApiProductDetailVariant[] | null | undefined,
): ApiProductDetailVariant | undefined {
  if (!variants?.length) return undefined;
  return (
    variants.find((v) => v.isDefault && v.isVisible !== false) ??
    variants.find((v) => v.isVisible !== false) ??
    variants[0]
  );
}

/** The kind of perfume the shop has words for; anything else is none. */
function readConcentration(value: string | null | undefined): ProductSummary["concentration"] {
  const code = value?.trim().toLowerCase();
  return code === "edp" || code === "extrait" ? code : null;
}

export function mapProductDetail(raw: ApiProductDetailData): ProductDetail | null {
  const product = raw.product;
  if (!product?.productId || !product.slug) return null;

  const variant = pickDefaultVariant(raw.variants);
  const priceSummary = variant?.priceSummary ?? raw.priceSummary;
  const inventorySummary = variant?.inventorySummary ?? raw.inventorySummary;
  // Same price rule as the backend's cart and checkout: no valid flag, no price.
  const { price, currency } = readSellingMoney(
    priceSummary,
    raw.context?.currencyCode,
  );
  const availableQty = parseMoney(inventorySummary?.availableQty);
  const isSellableRoot = raw.isSellable ?? variant?.isSellable;
  const sellabilityStatus = variant?.sellabilityStatus ?? undefined;
  const inStock = readInStock(inventorySummary);
  const imageUrls = mapGalleryUrls(raw.media);
  const descriptionPlain =
    stripHtml(product.description) ||
    stripHtml(product.shortDescription) ||
    // No description: nothing (the Story tab hides), never a placeholder (UAE-G714).
    "";

  const collections: ProductCollectionRef[] = (raw.collections ?? [])
    .filter((c) => c.slug && c.name)
    .map((c) => ({
      name: c.name,
      slug: c.slug,
      isFeatured: c.isFeatured,
    }));

  const brandName = product.brandName?.trim() || undefined;
  // One pick of the product's own collection, the API's (breadcrumb, "More from …",
  // companions and this subtitle agree: UAE-G183).
  const rangeCollection =
    raw.rangeCollection?.slug && raw.rangeCollection.name
      ? (collections.find((c) => c.slug === raw.rangeCollection!.slug) ?? {
          name: raw.rangeCollection.name,
          slug: raw.rangeCollection.slug,
        })
      : null;

  return {
    id: product.productId,
    slug: product.slug,
    title: product.name,
    subtitle: brandName || rangeCollection?.name || undefined,
    description: descriptionPlain,
    seoTitle: product.seoTitle?.trim() || undefined,
    seoDescription: product.seoDescription?.trim() || undefined,
    seo: (product as { seo?: ProductSeoPackage | null }).seo ?? null,
    price,
    currency,
    imageUrl: imageUrls[0] ?? null,
    imageUrls,
    sku: variant?.sku ?? undefined,
    variantId: variant?.variantId ?? product.productId,
    isSellable: Boolean(isSellableRoot) && price != null,
    isVisible: Boolean(raw.isVisible ?? true),
    sellabilityStatus,
    inStock,
    availableQty: availableQty ?? undefined,
    fewLeft: readFewLeft(inventorySummary),
    blockReasons: raw.blockReasons ?? variant?.blockReasons ?? undefined,
    brandName,
    collections,
    rangeCollection,
    tileColor: tileColorKey(product.tileColor),
    pageTemplate: product.pageTemplate === "design-1" || product.pageTemplate === "design-2" ? product.pageTemplate : null,
    fragranceFamilyCodes: readFragranceFamilyCodes(product.fragranceFamilyCodes),
    // The cards' facts ("EDP · MEN · 100ML"): the product page names them the same way.
    targetGender: (product as { targetGender?: ProductSummary["targetGender"] }).targetGender ?? null,
    formatLabel: (product as { formatLabel?: string | null }).formatLabel?.trim() || null,
    concentration: readConcentration((product as { concentration?: string | null }).concentration),
    // Variants may not carry the markdown; the product-level summary does.
    ...markdownFields(
      readMarkdown(priceSummary) ? priceSummary : raw.priceSummary,
    ),
    pdpMetafields: pickPdpMetafields(
      raw.pdpMetafields ?? product.pdpMetafields,
    ),
    metafields: readStorefrontMetafields(raw.metafields ?? product.metafields),
    prVideo: pickPrVideo(raw),
    shippingPromise: parseShippingPromise(raw.shippingPromise),
    // Absent from an older backend: allowed, as before.
    codAllowed: raw.codAllowed !== false,
    notReturnable: Boolean(variant?.sku && raw.nonReturnableSkus?.includes(variant.sku)),
    reviews: parsePdpReviews(raw.reviews),
    sets: parseProductSets(raw.bundles),
  };
}

function contextQs(
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
) {
  return storefrontContextQuery({
    ...market,
    zoneCode: zoneCode?.trim() || market?.zoneCode,
  });
}

function normalizePagination(
  raw: ApiProductListData["pagination"] | undefined,
  page: number,
  limit: number,
  productCount: number,
): CatalogPagination {
  const total = Math.max(0, Number(raw?.total ?? productCount) || productCount);
  const resolvedLimit = Math.max(1, Number(raw?.limit ?? limit) || limit);
  const resolvedPage = Math.max(1, Number(raw?.page ?? page) || page);
  const totalPages = Math.max(
    1,
    Number(raw?.totalPages) || Math.ceil(total / resolvedLimit) || 1,
  );
  return {
    page: resolvedPage,
    limit: resolvedLimit,
    total,
    totalPages,
  };
}

/** Listing cards from the API (a list the page asked for by id, e.g. the thank-you page offer). */
export function mapCatalogProductCards(raw: unknown[], marketCurrency?: string | null): ProductDetail[] {
  return raw.map((card) => mapProduct(card as ApiCatalogProduct, marketCurrency));
}

function mapProductList(
  data: ApiProductListData,
  page: number,
  limit: number,
): ProductListResult {
  const products = (data.products ?? []).map((raw) =>
    mapProduct(raw, data.context?.currencyCode),
  );
  return {
    products,
    pagination: normalizePagination(
      data.pagination,
      page,
      limit,
      products.length,
    ),
    facets: parseCatalogFacets(data.facets),
  };
}

export const CATALOG_SEARCH_PAGE_SIZE = 20;

export type CatalogSearchSort =
  "relevance" | "newest" | "price_asc" | "price_desc" | "name_asc" | "name_desc";

/**
 * Search results start in "Best match" order (C18). "Newest" is an order by date (BUG-045): a lookup
 * of a few results by SKU without an order must not use it, or the exact hit can fall off the list.
 */
export const DEFAULT_SEARCH_SORT: CatalogSearchSort = "relevance";

export type CatalogSearchOptions = {
  q: string;
  page?: number;
  limit?: number;
  sort?: CatalogSearchSort;
  onlySellable?: boolean;
  /** Selected market. Channel and currency are sent as returned by the markets API. */
  context?: StorefrontContextInput | null;
};

/**
 * `GET /storefront/catalog/search` — public, market-scoped catalog search.
 *
 * Sends `salesChannelCode` alongside the usual context, per the search guide.
 * Callers must not pass a blank `q`: the endpoint answers it with the entire
 * catalog (474 rows), which is a dump, not a search result.
 */
export async function fetchCatalogSearch(
  zoneCode: string | null | undefined,
  options: CatalogSearchOptions,
): Promise<ProductListResult> {
  const q = options.q.trim();
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.max(1, options.limit ?? CATALOG_SEARCH_PAGE_SIZE);
  const sort = options.sort ?? DEFAULT_SEARCH_SORT;
  const onlySellable = options.onlySellable !== false;

  const qs = new URLSearchParams(contextQs(zoneCode, options.context));
  qs.set("q", q);
  qs.set("onlySellable", onlySellable ? "true" : "false");
  qs.set("page", String(page));
  qs.set("limit", String(limit));
  qs.set("sort", sort);

  const data = await apiGet<ApiProductListData>(
    `/storefront/catalog/search?${qs.toString()}`,
    { skipAuth: true },
  );
  const mapped = mapProductList(data, page, limit);
  return {
    ...mapped,
    pagination: {
      ...mapped.pagination,
      total: Math.max(mapped.pagination.total, mapped.products.length),
    },
    search: parseSearchReading(data.search),
  };
}

export type SearchSuggestResult = {
  /**
   * The words this answers, as typed. The field keeps the previous answer on screen while the next is
   * on its way, so what is typed by then may be other words.
   */
  query: string;
  reading: SearchReading;
  completions: SearchCompletion[];
  products: ProductSummary[];
  /** Products the results page lists for what is typed. */
  total: number;
};

/**
 * `GET /storefront/catalog/search/suggest` — what the search field offers while a shopper types
 * (SEARCH-ENT): the best products, ways to finish the words, and the collections, scent families and
 * notes they name. Not counted as a search.
 */
export async function fetchSearchSuggest(
  zoneCode: string | null | undefined,
  options: { q: string; limit?: number; context?: StorefrontContextInput | null; signal?: AbortSignal },
): Promise<SearchSuggestResult> {
  const qs = new URLSearchParams(contextQs(zoneCode, options.context));
  qs.set("q", options.q.trim());
  if (options.limit) qs.set("limit", String(options.limit));
  const data = await apiGet<ApiProductListData & { completions?: unknown; named?: unknown; total?: number } & Record<string, unknown>>(
    `/storefront/catalog/search/suggest?${qs.toString()}`,
    { skipAuth: true, signal: options.signal },
  );
  const products = (data.products ?? []).map((raw) => mapProduct(raw, data.context?.currencyCode));
  const reading = parseSearchReading(data) ?? {
    query: options.q.trim(),
    correctedQuery: null,
    relaxed: false,
    unmatchedWords: [],
    named: [],
    explore: [],
  };
  return {
    query: options.q.trim(),
    reading,
    completions: parseSearchCompletions(data.completions),
    products,
    total: Math.max(Number(data.total) || 0, products.length),
  };
}

/**
 * The text older builds put in place of a missing description. Nothing shows it any more
 * (UAE-G714: shoppers saw it on the product page); kept so a cached answer that still
 * carries it is treated as no description.
 */
export const PRODUCT_DESCRIPTION_PLACEHOLDER =
  "Product details will appear once the catalog is fully refreshed.";

/** The product's own description, or undefined when it only has the placeholder. */
export function realProductDescription(
  description: string | null | undefined,
): string | undefined {
  const text = description?.trim();
  return text && text !== PRODUCT_DESCRIPTION_PLACEHOLDER ? text : undefined;
}

/**
 * Meta description for a product with no SEO description: the start of its own
 * description as plain text, at most 160 characters (what Google shows), ending
 * on a full sentence when one ends after ~104 characters, else at a word with "…".
 * Shopify uses the first 320 characters cut mid-word, which Google cuts again.
 * The admin preview uses the same rule (catalog/utils/productSeoFallback.utils.ts).
 */
export function productMetaDescription(
  description: string | null | undefined,
  maxLength = 160,
): string | undefined {
  const real = realProductDescription(description);
  if (!real) return undefined;
  const text = real
    // Some imported texts carry "\n" as two characters.
    .replace(/\\[nrt]/g, " ")
    .replace(/Â(?=[\s ])/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return undefined;
  if (text.length <= maxLength) return text;
  const window = text.slice(0, maxLength);
  const sentenceEnd = Math.max(
    window.lastIndexOf(". "),
    window.lastIndexOf("! "),
    window.lastIndexOf("? "),
  );
  if (sentenceEnd >= maxLength * 0.65) return window.slice(0, sentenceEnd + 1);
  const cut = text.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

export async function fetchProducts(
  zoneCode?: string | null,
  options?: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, options?.limit ?? CATALOG_PAGE_SIZE);
  const qs = new URLSearchParams(contextQs(zoneCode, market));
  applyCatalogListingParams(qs, { ...options, page, limit });
  const data = await apiGet<ApiProductListData>(
    `/storefront/catalog/products?${qs}`,
    { skipAuth: true },
  );
  return mapProductList(data, page, limit);
}

/**
 * O5: the shop's product listing over an offer's own products (same filters, sort, paging and
 * cards as `fetchProducts`), with the offer's header. The shopper's sign-in is sent: an offer for
 * members lists its pieces to them. A 404 (ended, not offered here, no product here) is an answer,
 * not a failure: the page says the offer has ended instead of offering "Try again".
 */
export async function fetchOfferProducts(
  code: string,
  zoneCode?: string | null,
  options?: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, options?.limit ?? CATALOG_PAGE_SIZE);
  const qs = new URLSearchParams(contextQs(zoneCode, market));
  applyCatalogListingParams(qs, { ...options, page, limit });
  try {
    const data = await shopperGet<
      ApiProductListData & { offer?: OfferListHeader | null; unavailable?: unknown }
    >(`/storefront/promotions/offers/${encodeURIComponent(code)}/products?${qs}`);
    const unavailable = readOfferUnavailable(data.unavailable);
    return {
      ...mapProductList(data, page, limit),
      offer: unavailable ? null : (data.offer ?? null),
      offerEnded: unavailable != null,
      offerUnavailable: unavailable,
    };
  } catch (error) {
    // An older server answered 404 for every offer it could not list.
    if (error instanceof ApiClientError && error.status === 404) {
      return {
        ...mapProductList({} as ApiProductListData, page, limit),
        offer: null,
        offerEnded: true,
        offerUnavailable: { reason: "NOT_FOUND", publicTitle: null, endsAt: null, path: null },
      };
    }
    throw error;
  }
}

/**
 * The API could not be reached or failed (network error, 5xx): not an answer
 * about the document. Callers throw it, so the error view and "Try again"
 * show and no "not found" page is cached.
 */
export function isCatalogUnavailable(error: unknown): boolean {
  return !(error instanceof ApiClientError) || error.status >= 500;
}

/**
 * Product by public address, telling "does not exist" apart from "could not load".
 * - `missing`: the API answered 404 and no product has this exact slug/SKU/id,
 *   so the page must respond 404 (never a 200 page or another product).
 * - API unreachable or 5xx: throws (error view with retry; never a 404).
 * - Any other failure (4xx): product null, missing false (page renders; the client retries).
 */
export async function fetchProductBySlugOutcome(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<{ product: ProductDetail | null; missing: boolean }> {
  const qs = contextQs(zoneCode, market);
  let detailMissing = false;

  try {
    const data = await apiGet<ApiProductDetailData>(
      `/storefront/catalog/products/${encodeURIComponent(slug)}?${qs}`,
      { skipAuth: true },
    );
    const mapped = mapProductDetail(data);
    if (mapped) return { product: mapped, missing: false };
    detailMissing = true;
  } catch (error) {
    if (isCatalogUnavailable(error)) throw error;
    detailMissing = error instanceof ApiClientError && error.status === 404;
  }

  // Fallback for SKU / product-id links only. An exact match is required:
  // a fuzzy "first search result" would open a different product.
  try {
    const bySearch = await apiGet<ApiProductListData>(
      `/storefront/catalog/search?${qs}&q=${encodeURIComponent(slug)}&limit=5`,
      { skipAuth: true },
    );
    const wanted = slug.trim().toLowerCase();
    const hit = bySearch.products?.find(
      (p) =>
        p.slug?.toLowerCase() === wanted ||
        p.sku?.toLowerCase() === wanted ||
        p.productId === slug,
    );
    if (hit)
      return {
        product: mapProduct(hit, bySearch.context?.currencyCode),
        missing: false,
      };
    return { product: null, missing: detailMissing };
  } catch (error) {
    if (isCatalogUnavailable(error)) throw error;
    // Search refused the lookup (4xx): the detail's own 404 still stands.
    return { product: null, missing: detailMissing };
  }
}

/** One bottle of a fragrance sold in several bottles or sizes (UAE-G168). */
export type ScentGroupBottle = ProductDetail & {
  /** The size the product page shows ("EDP 95 ML"), when the catalogue has one. */
  size: string | null;
};

/**
 * Every bottle of the product's fragrance group in this market, the main
 * (largest) bottle first, the product itself included. Empty when the product
 * is on its own here.
 */
export async function fetchScentGroup(
  productId: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<ScentGroupBottle[]> {
  const data = await apiGet<{
    scentGroupCode: string | null;
    items: Array<ApiCatalogProduct & { size?: string | null }>;
    context?: ApiResponseMarket | null;
  }>(
    `/storefront/catalog/products/${encodeURIComponent(productId)}/scent-group?${contextQs(zoneCode, market)}`,
    { skipAuth: true },
  );
  return (data.items ?? [])
    .filter((item) => item.slug)
    .map((item) => ({
      ...mapProduct(item, data.context?.currencyCode),
      size: item.size?.trim() || null,
    }));
}

export async function fetchProductBySlug(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<ProductDetail | null> {
  return (await fetchProductBySlugOutcome(slug, zoneCode, market)).product;
}

/** One collection banner slide, for the page language (backend `slides`). */
export type CatalogBannerSlide = {
  image: string;
  imageWidth: number | null;
  imageHeight: number | null;
  imageTablet: string | null;
  imageTabletWidth: number | null;
  imageTabletHeight: number | null;
  imageMobile: string | null;
  imageMobileWidth: number | null;
  imageMobileHeight: number | null;
  imageAlt: string | null;
  /** Where a tap on the slide goes: a shop path or an https address. */
  href: string | null;
};

function positiveOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

function bannerUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (/^https:\/\//i.test(url)) return url;
  return url.startsWith("/") && !url.startsWith("//") ? url : null;
}

/** The API's slides, kept only when safe to show (https or site paths; links likewise). */
export function mapBannerSlides(raw: unknown): CatalogBannerSlide[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry): CatalogBannerSlide[] => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    const image = bannerUrl(row.image);
    if (!image) return [];
    return [
      {
        image,
        imageWidth: positiveOrNull(row.imageWidth),
        imageHeight: positiveOrNull(row.imageHeight),
        imageTablet: bannerUrl(row.imageTablet),
        imageTabletWidth: positiveOrNull(row.imageTabletWidth),
        imageTabletHeight: positiveOrNull(row.imageTabletHeight),
        imageMobile: bannerUrl(row.imageMobile),
        imageMobileWidth: positiveOrNull(row.imageMobileWidth),
        imageMobileHeight: positiveOrNull(row.imageMobileHeight),
        imageAlt: typeof row.imageAlt === "string" && row.imageAlt.trim() ? row.imageAlt.trim() : null,
        href: bannerUrl(row.href),
      },
    ];
  });
}

export type CatalogCollection = {
  id: string;
  code?: string;
  slug: string;
  name: string;
  description?: string | null;
  sortOrder?: number;
  productCount?: number;
  /** Page heading when the store shows one other than the name (Shopify
   *  custom.collection_name / collection_heading); null → the name. */
  heading?: string | null;
  /** The page design this collection opens in (Shopify's theme template): "design-1", "design-2" or
   *  "scent-society"; null → the market's choice (Website → Page designs → Collection). */
  pageTemplate?: string | null;
  /** Collection banner for the page language (imported from the store's
   *  theme banners); null → the storefront's designed hero. */
  image?: string | null;
  /** The list only: photos of its best sellers, when the collection has no picture of its own. */
  photos?: string[];
  imageAlt?: string | null;
  /** Banner version for small screens, when the store has one. */
  imageMobile?: string | null;
  /** Banner pixel sizes (when known): the page reserves the space, no layout shift. */
  imageWidth?: number | null;
  imageHeight?: number | null;
  imageMobileWidth?: number | null;
  imageMobileHeight?: number | null;
  /** Banner version for tablets (768–1279px), when set; else the desktop banner. */
  imageTablet?: string | null;
  imageTabletWidth?: number | null;
  imageTabletHeight?: number | null;
  /** Every banner slide in order (slide 1 = the image fields above); 2+ make a slideshow. */
  slides?: CatalogBannerSlide[];
  /** The page opens in the order of its products, not on the highest price (older backends: absent). */
  opensInOwnOrder?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  /** SEO text block above the footer (market + language); null when none. */
  seoContent?: CollectionSeoContent | null;
  /** Questions and answers on the collection page (FAQ section + schema); null when none. */
  faq?: SeoFaqContent | null;
  customMetafields?: Record<string, unknown> | null;
  /** Typed website-visible fields (`metafields`, UAE-G1145); empty from older backends. */
  metafields?: StorefrontMetafield[];
};

type ApiCollectionDetailData = Omit<CatalogCollection, "metafields"> & {
  item?: (Omit<CatalogCollection, "metafields"> & { metafields?: unknown }) | null;
  metafields?: unknown;
};

function mapCollectionDetail(
  raw: ApiCollectionDetailData | null | undefined,
): CatalogCollection | null {
  const item = raw?.item ?? raw;
  if (!item?.slug) return null;
  return {
    id: item.id,
    code: item.code,
    slug: item.slug,
    name: item.name,
    heading: item.heading?.trim() || null,
    pageTemplate: item.pageTemplate ?? null,
    description: item.description,
    sortOrder: item.sortOrder,
    productCount: item.productCount,
    image: item.image,
    imageAlt: item.imageAlt,
    imageMobile: item.imageMobile ?? null,
    imageWidth: item.imageWidth ?? null,
    imageHeight: item.imageHeight ?? null,
    imageMobileWidth: item.imageMobileWidth ?? null,
    imageMobileHeight: item.imageMobileHeight ?? null,
    imageTablet: item.imageTablet ?? null,
    imageTabletWidth: item.imageTabletWidth ?? null,
    imageTabletHeight: item.imageTabletHeight ?? null,
    slides: mapBannerSlides(item.slides),
    opensInOwnOrder: item.opensInOwnOrder === true,
    seoTitle: item.seoTitle ?? raw?.seoTitle,
    seoDescription: item.seoDescription ?? raw?.seoDescription,
    seoContent: item.seoContent ?? raw?.seoContent ?? null,
    faq: item.faq ?? raw?.faq ?? null,
    customMetafields: item.customMetafields ?? raw?.customMetafields ?? null,
    metafields: readStorefrontMetafields(item.metafields ?? raw?.metafields),
  };
}

type ApiCollectionListData = {
  items: CatalogCollection[];
};

/** One public address from the backend sitemap (market-visible only). */
export type CatalogSitemapEntry = {
  entityType: "PRODUCT" | "COLLECTION" | "CATEGORY";
  path: string;
  updatedAt: string | null;
  noindex?: boolean;
};

export type CatalogSitemap = {
  entries: CatalogSitemapEntry[];
  /** Every address the brand's SEO Management publishes as noindex in this market (any page type). */
  noindexPaths: string[];
};

/** Every product, collection and category visible in the market, with its market address. */
export async function fetchCatalogSitemap(
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<CatalogSitemap> {
  const data = await apiGet<{
    entries?: CatalogSitemapEntry[];
    noindexPaths?: string[];
  }>(`/storefront/catalog/seo/sitemap?${contextQs(zoneCode, market)}`, {
    skipAuth: true,
  });
  return { entries: data.entries ?? [], noindexPaths: data.noindexPaths ?? [] };
}

export async function fetchCollections(
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<CatalogCollection[]> {
  const data = await apiGet<ApiCollectionListData>(
    `/storefront/catalog/collections?${contextQs(zoneCode, market)}`,
    { skipAuth: true },
  );
  return data.items ?? [];
}

/** A catalog category — what navigation `CATEGORY` items (`/categories/:slug`) point at. */
export type CatalogCategory = {
  id: string;
  code?: string;
  slug: string;
  name: string;
  description?: string | null;
  parentId?: string | null;
  sortOrder?: number;
  productCount?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  image?: string | null;
  imageAlt?: string | null;
};

/** GET /storefront/catalog/categories/:slug — `null` when it doesn't resolve. */
/** Category by slug; `missing` only when the API answered 404 (page must 404). */
export async function fetchCategoryBySlugOutcome(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<{ category: CatalogCategory | null; missing: boolean }> {
  try {
    const category = await apiGet<CatalogCategory>(
      `/storefront/catalog/categories/${encodeURIComponent(slug)}?${contextQs(zoneCode, market)}`,
      { skipAuth: true },
    );
    return { category, missing: false };
  } catch (error) {
    // Unreachable / 5xx: thrown (error view), never read as "not found".
    if (isCatalogUnavailable(error)) throw error;
    return {
      category: null,
      missing: error instanceof ApiClientError && error.status === 404,
    };
  }
}

export async function fetchCategoryBySlug(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<CatalogCategory | null> {
  try {
    return (await fetchCategoryBySlugOutcome(slug, zoneCode, market)).category;
  } catch {
    // Banner text only: the listing shows its own error and retry.
    return null;
  }
}

/** GET /storefront/catalog/categories/:slug/products */
export async function fetchCategoryProducts(
  slug: string,
  zoneCode?: string | null,
  options?: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, options?.limit ?? CATALOG_PAGE_SIZE);
  const qs = new URLSearchParams(contextQs(zoneCode, market));
  applyCatalogListingParams(qs, { ...options, page, limit });
  const data = await apiGet<ApiProductListData>(
    `/storefront/catalog/categories/${encodeURIComponent(slug)}/products?${qs}`,
    { skipAuth: true },
  );
  return mapProductList(data, page, limit);
}

export async function fetchCollectionBySlug(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<CatalogCollection | null> {
  try {
    return (await fetchCollectionBySlugOutcome(slug, zoneCode, market))
      .collection;
  } catch {
    // Banner text only: the listing shows its own error and retry.
    return null;
  }
}

/**
 * Collection by handle for the server page. `missing` only on the API's 404;
 * unreachable / 5xx is thrown, so the page shows the error view instead of
 * caching an empty or "not found" collection.
 */
export async function fetchCollectionBySlugOutcome(
  slug: string,
  zoneCode?: string | null,
  market?: StorefrontContextInput | null,
): Promise<{ collection: CatalogCollection | null; missing: boolean }> {
  try {
    const data = await apiGet<ApiCollectionDetailData>(
      `/storefront/catalog/collections/${encodeURIComponent(slug)}?${contextQs(zoneCode, market)}`,
      { skipAuth: true },
    );
    return { collection: mapCollectionDetail(data), missing: false };
  } catch (error) {
    if (isCatalogUnavailable(error)) throw error;
    return {
      collection: null,
      missing: error instanceof ApiClientError && error.status === 404,
    };
  }
}

export async function fetchCollectionProducts(
  slug: string,
  zoneCode?: string | null,
  options?: CatalogListingFilters,
  market?: StorefrontContextInput | null,
): Promise<ProductListResult> {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.max(1, options?.limit ?? CATALOG_PAGE_SIZE);
  const qs = new URLSearchParams(contextQs(zoneCode, market));
  applyCatalogListingParams(qs, { ...options, page, limit });
  const data = await apiGet<ApiProductListData>(
    `/storefront/catalog/collections/${encodeURIComponent(slug)}/products?${qs}`,
    { skipAuth: true },
  );
  return mapProductList(data, page, limit);
}

/**
 * Why an offer's products cannot be listed (O5): it ENDED (on `endsAt`), is NOT_IN_MARKET, is
 * shopped ELSEWHERE (`path`: a bundle's build page or a collection), or there is NOT_FOUND such offer.
 */
export type OfferUnavailable = {
  reason: "ENDED" | "NOT_IN_MARKET" | "ELSEWHERE" | "NOT_FOUND";
  publicTitle: string | null;
  endsAt: string | null;
  path: string | null;
};

const OFFER_UNAVAILABLE_REASONS = new Set(["ENDED", "NOT_IN_MARKET", "ELSEWHERE", "NOT_FOUND"]);

function readOfferUnavailable(raw: unknown): OfferUnavailable | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const reason = typeof row.reason === "string" && OFFER_UNAVAILABLE_REASONS.has(row.reason) ? row.reason : "NOT_FOUND";
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
  const path = text(row.path);
  return {
    reason: reason as OfferUnavailable["reason"],
    publicTitle: text(row.publicTitle),
    endsAt: text(row.endsAt),
    // Only an address on this site.
    path: path && path.startsWith("/") && !path.startsWith("//") ? path : null,
  };
}
