import { notFound } from "next/navigation";
import { cache } from "react";
import { fetchShopReviews, fetchShopReviewSummary } from "@/features/catalog/api/reviews.service";
import type { StorefrontShopReviews } from "@/features/catalog/types/pdpReviews";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";

/**
 * The first page of every review the request's market shows, in the market's own order (Admin →
 * Reviews → Settings), and their stars. Cached per request: metadata and page share the calls. A
 * failed read throws, so the last complete page stays cached instead of an empty one.
 */
export const loadShopReviews = cache(async (): Promise<{ reviews: StorefrontShopReviews }> => {
  const { zoneCode, contentLanguage, locale } = await resolveRequestCatalogMarket();
  const market = { zoneCode, languageCode: contentLanguage || locale };
  const shop = await fetchShopReviewSummary(market);
  if (!shop) notFound();
  const { summary, display, sort } = shop;
  const page = summary.reviewCount > 0 ? await fetchShopReviews({ sort }, market) : { items: [], total: 0 };
  return { reviews: { summary, display, sort, ...page } };
});
