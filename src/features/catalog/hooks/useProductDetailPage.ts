"use client";

import { cartLineForProduct } from "@/features/cart/utils/lineLimit";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReturnsPolicy } from "@/features/afterSales/hooks/useAfterSales";
import { returnPromise } from "@/features/afterSales/utils/returnPromise";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useQuery } from "@tanstack/react-query";
import { trackProductViewed } from "@/lib/analytics/siteEvents";
import { ensureInsiderProductPage } from "@/lib/insider";
import { useMarket } from "@/providers/MarketProvider";
import { MERCH_RAIL_SLUGS, useMerchRail } from "@/features/merchandising";
import { useBrowsedCollection } from "@/features/merchandising/utils/browsedCollection";
import { rememberViewedProduct } from "@/features/promotions/utils/emptyBagMemory";
import { useCartStore } from "@/stores/useCartStore";
import { catalogKeys, fetchCollectionProducts, fetchProductBySlug } from "../api/catalog.service";
import type { ProductDetail } from "../types/product";
import { toCatalogProduct } from "../utils/toCatalogProduct";
import { pyramidFromMetafields } from "../utils/pdpMetafields";
import { moreDetailsFields } from "../utils/storefrontMetafields";
import { leavesOnText } from "@/lib/format/closedDays";
import { returnPromiseLine, shippingDaysLine, shippingThresholdLine } from "../utils/pdpShipping";
import { useMarketDocument } from "./useMarketDocument";
import { useProductSource } from "./productSource";
import { useAdViewContent } from "@/lib/analytics/useAdEvents";
import { useProductDisplayPrice } from "@/features/promotions/hooks/useProductDisplayPrice";
import { shownPrice } from "@/features/catalog/utils/displayPrice";

/** The bag line of a product (lives with the cart's line limit; kept here for existing imports). */
export { cartLineForProduct };

/** The catalog's "no description yet" text is not a description. */
const DESCRIPTION_PLACEHOLDER_PREFIX = "Product details will appear";

export type ProductDetailPageInput = {
  /** Product the server rendered (null when it could not be loaded there). */
  product: ProductDetail | null;
  /** Market the server rendered `product` for. */
  serverZoneCode?: string | null;
  /** Route slug. */
  slug: string;
};

/**
 * Everything a product page needs besides its look, shared by every brand:
 * the product for the shopper's market (server copy, or the client's own for
 * another market), its bag line, notes, delivery promise, reviews, images that
 * failed to load, the related rails, and the page-view side effects
 * (Insider product page, "recently viewed").
 */
export function useProductDetailPage({ product: serverDetail, serverZoneCode = null, slug: routeSlug }: ProductDetailPageInput) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const { marketId } = useMarket();
  const zoneCode = marketId ?? "";
  // A page may load the product from its own source (a subscriber's early access to a launch).
  const source = useProductSource();
  // The page is prerendered for the default market: another market loads its own product.
  // Live (UAE-G452): price, stock and "Only N left" come from the backend's current answer.
  const { data: detail, otherMarket, query: clientProduct } = useMarketDocument({
    server: serverDetail,
    serverZoneCode,
    live: true,
    queryKey: (zone) =>
      source ? [...catalogKeys.detail(routeSlug, zone), source.key] : catalogKeys.detail(routeSlug, zone),
    fetch: (market) =>
      source ? source.fetch(routeSlug, market) : fetchProductBySlug(routeSlug, market.zoneCode, market),
  });
  const apiProduct = detail;
  const slug = detail?.slug || routeSlug;

  const product = useMemo(
    () => (apiProduct ? toCatalogProduct(apiProduct) : undefined),
    [apiProduct],
  );

  const livePyramid = useMemo(() => pyramidFromMetafields(apiProduct?.pdpMetafields), [apiProduct]);
  const metafields = apiProduct?.pdpMetafields;
  // "More details": website-visible fields with no layout of their own (UAE-G1145).
  const moreDetails = useMemo(() => moreDetailsFields(apiProduct?.metafields, "PRODUCT"), [apiProduct]);
  const shippingPromise = apiProduct?.shippingPromise ?? null;
  const pdpReviews = apiProduct?.reviews ?? null;
  const reviewSummary = pdpReviews?.summary;
  // Stars under the name: the server's rule (Admin → Reviews → Settings), the same one the
  // product's structured data follows (UAE-G459).
  const showReviewRating = Boolean(reviewSummary && pdpReviews?.starsVisible);
  const daysLine = shippingPromise ? shippingDaysLine(shippingPromise, t, locale) : null;
  const leavesLine = leavesOnText(shippingPromise?.leavesOn, t, locale);
  const thresholdLine = shippingPromise ? shippingThresholdLine(shippingPromise, t) : null;
  // The return promise from the market's after-sales policy (D128/D133), both brands: the same rule
  // as the page's structured data, never a fixed number of days.
  const returnsPolicy = useReturnsPolicy({ mode: "market", zoneCode }).data;
  const notReturnable = apiProduct?.notReturnable;
  const returnsPromise = useMemo(() => returnPromise(returnsPolicy, notReturnable), [returnsPolicy, notReturnable]);
  const returnLine = returnPromiseLine(returnsPromise, t);

  const [failedImages, setFailedImages] = useState<string[]>([]);
  const markFailed = useCallback((src: string) => {
    setFailedImages((prev) => (prev.includes(src) ? prev : [...prev, src]));
  }, []);

  const lines = useCartStore((s) => s.lines);
  const cartLine = useMemo(
    () => (product ? cartLineForProduct(lines, product) : undefined),
    [lines, product],
  );

  // The ad pixels get the price this shopper sees (with an automatic offer), so only once it is known.
  const shown = shownPrice(useProductDisplayPrice(product));
  // Not while the price is pending: the list price may not be what the shopper then sees.
  useAdViewContent(
    product && shown && !shown.pending ? { sku: product.sku, name: product.title, price: shown.now, currency: shown.currency } : null,
  );

  useEffect(() => {
    if (!product) return;
    const category =
      apiProduct?.collections?.find((collection) => collection.isFeatured)?.name ||
      apiProduct?.collections?.[0]?.name ||
      product.houseCollection ||
      null;
    // Our own product view, independent of Insider (which may be off or not consented to).
    trackProductViewed({
      productId: product.id,
      variantId: product.variantId,
      sku: product.sku || product.variantId || product.id,
      // The product's market currency; left out (null) when the API named none.
      currencyCode: product.currency,
    });
    // Insider's product needs its currency: a product without one is not reported in a guessed
    // currency (AED in Kuwait would mis-state the market's revenue).
    if (!product.currency) return;
    ensureInsiderProductPage({
      id: product.variantId || product.id,
      sku: product.sku || product.variantId || product.id,
      name: product.title,
      price: product.price ?? 0,
      currency: product.currency,
      imageUrl: product.imageUrl ?? product.imageUrls?.[0] ?? null,
      category,
      brand: apiProduct?.brandName ?? null,
      // The server's count; none sent, none reported (never a made-up 0 or 1).
      stock: product.availableQty,
      size: product.subtitle,
      groupcode: product.id,
    });
  }, [apiProduct, product]);

  useEffect(() => {
    if (apiProduct?.id) rememberViewedProduct(apiProduct.id);
  }, [apiProduct?.id]);

  const youMayAlsoLikeRail = useMerchRail(MERCH_RAIL_SLUGS.pdpAlsoLike, product?.id ? [product.id] : []);

  // The collection the shopper came from (when the product is in it), else the
  // product's own collection as the API picks it: the companions make the same pick
  // (UAE-G183), so the breadcrumb and every "More from …" name one collection.
  const browsedCollection = useBrowsedCollection(apiProduct?.collections);
  const moreFromCollection = browsedCollection ?? apiProduct?.rangeCollection ?? null;
  const { data: moreFromFeed } = useQuery({
    queryKey: catalogKeys.collectionProducts(moreFromCollection?.slug ?? "", zoneCode, 1, 12, true),
    queryFn: () =>
      fetchCollectionProducts(moreFromCollection!.slug, zoneCode, {
        page: 1,
        limit: 12,
        onlySellable: true,
      }),
    enabled: Boolean(zoneCode && moreFromCollection?.slug),
    retry: false,
  });

  /**
   * Up to 4 more products of `moreFromCollection` (not this one). What the bag holds stays in the
   * row: its card shows how many, with - and +. Leaving it out made the card vanish on Add and put
   * another product, with its own Add to bag, under the shopper's finger (owner, 2026-12-25).
   */
  const related = useMemo(() => {
    if (!product) return [];
    return (moreFromFeed?.products ?? [])
      .filter((item) => item.id !== product.id && item.slug !== product.slug)
      .filter((item) => item.isSellable !== false)
      .map((item) => toCatalogProduct(item))
      .slice(0, 4);
  }, [moreFromFeed, product]);

  /** Up to 4 picks of the "you may also like" merchandising rail (not already in `related`). */
  const youMayAlsoLike = useMemo(() => {
    const usedIds = new Set(related.map((item) => item.id));
    return youMayAlsoLikeRail.filter((item) => !usedIds.has(item.id)).slice(0, 4);
  }, [youMayAlsoLikeRail, related]);

  const clientStillLoading =
    (!serverDetail || otherMarket) && !clientProduct.isFetched && !clientProduct.isError;

  const galleryImages = product
    ? (product.imageUrls?.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [])
        .filter((src, index, arr): src is string => Boolean(src) && arr.indexOf(src) === index)
        .filter((src) => !failedImages.includes(src))
    : [];
  const prVideo =
    apiProduct?.prVideo && !failedImages.includes(apiProduct.prVideo.url) ? apiProduct.prVideo : undefined;
  const description =
    apiProduct?.description && !apiProduct.description.startsWith(DESCRIPTION_PLACEHOLDER_PREFIX)
      ? apiProduct.description
      : null;

  return {
    /** The API product (detail fields: collections, reviews, metafields …). */
    detail: apiProduct ?? null,
    /** The same product with listing facets (cards, buy box). */
    product,
    slug,
    zoneCode,
    metafields,
    /** Fields for the brand's "More details" block (none: nothing drawn). */
    moreDetails,
    livePyramid,
    shippingPromise,
    pdpReviews,
    reviewSummary,
    showReviewRating,
    daysLine,
    leavesLine,
    thresholdLine,
    /** "Free returns within 14 days." (SA wording), from the market's policy; null: none. */
    returnLine,
    /** The return promise as facts, for a brand's own wording (Sapil's delivery notes). */
    returnPromise: returnsPromise,
    cartLine,
    galleryImages,
    prVideo,
    description,
    markImageFailed: markFailed,
    moreFromCollection,
    related,
    youMayAlsoLike,
    /** No product yet and the browser is still fetching it. */
    clientStillLoading,
    /** No product because the store could not be reached. */
    loadFailed: !product && clientProduct.isError,
    retry: () => void clientProduct.refetch(),
  };
}
