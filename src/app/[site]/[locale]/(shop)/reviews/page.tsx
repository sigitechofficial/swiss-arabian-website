import type { Metadata } from "next";
import { pageBreadcrumbJsonLd } from "@/features/catalog/components/CatalogJsonLd";
import { loadShopReviews } from "@/features/reviews/routes/shopReviewsData";
import { requireBrandFeature } from "@/lib/brand/featureGate";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import { pageMetadata } from "@/lib/seo/pageSeo";
import { CatalogJsonLd, ShopReviewsPageView } from "@brand-ui";

/** Kept 5 minutes, like the other listings. */
export const revalidate = 300;

const PATH = "/reviews";

export async function generateMetadata(): Promise<Metadata> {
  requireBrandFeature("reviews");
  const [{ t }, { reviews }] = await Promise.all([routeTranslator(), loadShopReviews()]);
  const base = await pageMetadata({
    path: PATH,
    title: t("reviews.eyebrow"),
    description: t("reviews.honestNote"),
  });
  // Nothing to read yet: kept out of search.
  return reviews.summary.reviewCount > 0 ? base : { ...base, robots: { index: false, follow: true } };
}

export default async function ReviewsPage() {
  requireBrandFeature("reviews");
  const [{ locale, t }, { reviews }] = await Promise.all([routeTranslator(), loadShopReviews()]);
  return (
    <>
      <CatalogJsonLd data={await pageBreadcrumbJsonLd(locale, { name: t("reviews.eyebrow"), path: PATH })} />
      <ShopReviewsPageView reviews={reviews} />
    </>
  );
}
