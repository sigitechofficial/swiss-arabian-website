import { apiGet } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { storefrontContextQuery } from "@/lib/storefront/context";
import type {
  BagAddOnsPlacement,
  BagAddOnsView,
  FragranceNotesView,
  ShopableVideoView,
  StorefrontMerchandisingDetailView,
  StorefrontProductCard,
} from "../types/merch";

export async function fetchMerchCollectionRail(
  slug: string,
): Promise<StorefrontMerchandisingDetailView | null> {
  const qs = new URLSearchParams(storefrontContextQuery());
  qs.set("includeProducts", "true");
  qs.set("productLimit", "12");
  try {
    const payload = await apiGet<StorefrontMerchandisingDetailView>(
      `/storefront/merchandising/collections/${encodeURIComponent(slug)}?${qs}`,
      { skipAuth: true },
    );
    const nested = (
      payload as StorefrontMerchandisingDetailView & {
        item?: { products?: StorefrontProductCard[] };
      }
    ).item?.products;
    return {
      ...payload,
      products: payload.products?.length ? payload.products : nested ?? [],
    };
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

const EMPTY_SHOPABLE: ShopableVideoView = {
  context: {
    zoneId: null,
    zoneCode: null,
    salesChannelCode: null,
    languageCode: null,
    currencyCode: null,
    legalEntityCode: null,
  },
  available: false,
  sectionTitle: null,
  collection: null,
  slides: [],
};

export async function fetchShopableVideo(): Promise<ShopableVideoView> {
  const qs = storefrontContextQuery();
  try {
    const payload = await apiGet<ShopableVideoView>(
      `/storefront/merchandising/shopable-video?${qs}`,
      { skipAuth: true },
    );
    return {
      ...payload,
      available: Boolean(payload.available),
      slides: Array.isArray(payload.slides) ? payload.slides : [],
    };
  } catch (error) {
    if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
      return EMPTY_SHOPABLE;
    }
    throw error;
  }
}

const EMPTY_FRAGRANCE_NOTES: FragranceNotesView = {
  context: {
    zoneId: null,
    zoneCode: null,
    salesChannelCode: null,
    languageCode: null,
    currencyCode: null,
    legalEntityCode: null,
  },
  available: false,
  sectionTitle: null,
  collection: null,
  tiles: [],
};

export async function fetchFragranceNotes(): Promise<FragranceNotesView> {
  const qs = storefrontContextQuery();
  try {
    const payload = await apiGet<FragranceNotesView>(
      `/storefront/merchandising/fragrance-notes?${qs}`,
      { skipAuth: true },
    );
    return {
      ...payload,
      available: Boolean(payload.available),
      tiles: Array.isArray(payload.tiles) ? payload.tiles : [],
    };
  } catch (error) {
    if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
      return EMPTY_FRAGRANCE_NOTES;
    }
    throw error;
  }
}

/** One collection with its summary (`includeSummary=true`): count, from-price and up to 3 product images. */
export type CollectionSummaryItem = {
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
  summary: {
    productCount: number;
    minPrice: string | null;
    currencyCode: string | null;
    images: Array<{ url: string; slug?: string | null; name?: string | null }>;
  } | null;
};

/** The market's merchandising collections with summaries (collection cards, "keep exploring"). */
export async function fetchCollectionSummaries(limit = 50): Promise<CollectionSummaryItem[]> {
  const qs = new URLSearchParams(storefrontContextQuery());
  qs.set("includeSummary", "true");
  qs.set("limit", String(limit));
  const payload = await apiGet<{ items?: Array<Partial<CollectionSummaryItem> & { slug?: string | null }> }>(
    `/storefront/merchandising/collections?${qs}`,
    { skipAuth: true },
  );
  return (payload.items ?? [])
    .filter((item): item is Partial<CollectionSummaryItem> & { slug: string } => Boolean(item.slug))
    .map((item) => ({
      slug: item.slug,
      name: item.name ?? item.slug,
      description: item.description ?? null,
      productCount: Number(item.productCount ?? item.summary?.productCount ?? 0) || 0,
      summary: item.summary
        ? {
            productCount: Number(item.summary.productCount ?? 0) || 0,
            minPrice: item.summary.minPrice != null ? String(item.summary.minPrice) : null,
            currencyCode: item.summary.currencyCode ?? null,
            images: (item.summary.images ?? []).filter((img) => Boolean(img?.url)),
          }
        : null,
    }));
}

const EMPTY_BAG_ADD_ONS: BagAddOnsView = {
  context: { zoneId: null, zoneCode: null, languageCode: null, currencyCode: null },
  available: false,
  products: [],
  addOnPriceCeiling: null,
};

/**
 * The bag and checkout "Don't miss this" rail for this bag (QA-70): pinned, bought-together and
 * add-on cards, each tagged with its `railSource`. The server leaves out the bag's products and
 * anything a shopper cannot add; a market without picks answers `available: false`.
 */
export async function fetchBagAddOns(input: {
  /** The page asking: a page the market switched off gets `available: false`. */
  placement: BagAddOnsPlacement;
  productIds: readonly string[];
  /** Products another list on the page shows (the offer quick-add picks): left out, rail refilled. */
  excludeProductIds?: readonly string[];
  bagSubtotal: number | null;
  freeDeliveryRemaining: string | number | null;
}): Promise<BagAddOnsView> {
  const qs = new URLSearchParams(storefrontContextQuery());
  qs.set("placement", input.placement);
  if (input.productIds.length) qs.set("productIds", input.productIds.join(","));
  if (input.excludeProductIds?.length) qs.set("excludeProductIds", [...input.excludeProductIds].sort().join(","));
  if (input.bagSubtotal != null && input.bagSubtotal > 0) qs.set("bagSubtotal", String(input.bagSubtotal));
  const remaining = input.freeDeliveryRemaining == null ? "" : String(input.freeDeliveryRemaining).trim();
  if (/^\d+(\.\d+)?$/.test(remaining) && Number(remaining) > 0) qs.set("freeDeliveryRemaining", remaining);
  try {
    const payload = await apiGet<BagAddOnsView>(`/storefront/bag-add-ons?${qs}`, { skipAuth: true });
    return { ...payload, products: Array.isArray(payload.products) ? payload.products : [] };
  } catch (error) {
    if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
      return EMPTY_BAG_ADD_ONS;
    }
    throw error;
  }
}
