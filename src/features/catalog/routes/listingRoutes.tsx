import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { Suspense, type ComponentProps, type ComponentType } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { permanentPageRedirect } from "@/lib/i18n/pageRedirect";
import { CatalogPageView } from "@/features/catalog/components/CatalogPageView";
import {
  CatalogPageViewFromUrl,
  CategoryDetailPageViewFromUrl,
  CollectionDetailPageViewFromUrl,
} from "@/features/catalog/components/ListingFromUrl";
import { COLLECTION_DEFAULT_SORT } from "@/features/catalog/types/catalogFacets";
import { CollectionDetailPageView } from "@/features/collections/components/CollectionDetailPageView";
import { CategoryDetailPageView } from "@/features/collections/components/CategoryDetailPageView";
import { CollectionSeoText } from "@/features/seo-footer/CollectionSeoText";
import { fillContentData } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import { seoFaqView } from "@/features/seo-faq/seoFaq";
import { SeoFaqSection } from "@/features/seo-faq/SeoFaqSection";
import {
  breadcrumbJsonLd,
  CatalogJsonLd,
  faqPageJsonLd,
  itemListJsonLd,
} from "@/features/catalog/components/CatalogJsonLd";
import { catalogAlternates, withLocalePrefix } from "@/lib/i18n/localePath";
import type { LocaleConfig, ShopLocale } from "@/lib/i18n/locales";
import type { ProductListResult } from "@/features/catalog/api/catalog.service";
import { listingPageParam } from "@/lib/i18n/localeRouting";
import { routeTranslator } from "@/lib/i18n/routeLocale";
import {
  canonicalCatalogPath,
  catalogMetadata,
  loadCatalogDocument,
  loadServerListing,
} from "@/lib/seo/catalogPage";
import {
  applySeoOverrides,
  loadPublishedPageSeo,
  pageJsonLd,
  pageMetadata,
} from "@/lib/seo/pageSeo";

/**
 * All products, a collection and a category: page 1 at the listing's own
 * route, page N at `…/p/[page]` (the proxy maps `?page=N` there). Neither
 * reads the request, so every page is prerendered and revalidated (ISR);
 * sort and price filters are applied in the browser.
 */

/**
 * The client view a listing route renders, as a pair: `View` for the server's
 * page (the Suspense fallback, prerendered and crawlable) and `FromUrl`, the
 * same view reading its filters from the address (?sort, ?maxPrice, ?page …).
 * Data loading, redirects, JSON-LD and metadata stay here; a brand passes its
 * own pair to change only the look (see src/brands/sapil/pages/catalog).
 */
export type ListingViewPair<P extends { listingQuery: unknown }> = {
  View: ComponentType<P>;
  FromUrl: ComponentType<Omit<P, "listingQuery"> & { serverPage: number }>;
};

export type ProductsListingViewProps = ComponentProps<typeof CatalogPageView>;
export type CollectionListingViewProps = ComponentProps<typeof CollectionDetailPageView>;
export type CategoryListingViewProps = ComponentProps<typeof CategoryDetailPageView>;
export type CollectionSeoTextProps = ComponentProps<typeof CollectionSeoText>;
/** The visible FAQ block (server-rendered: every answer in the HTML). */
export type SeoFaqBlock = typeof SeoFaqSection;

const DEFAULT_PRODUCTS_VIEW: ListingViewPair<ProductsListingViewProps> = {
  View: CatalogPageView,
  FromUrl: CatalogPageViewFromUrl,
};
const DEFAULT_COLLECTION_VIEW: ListingViewPair<CollectionListingViewProps> & {
  SeoText: ComponentType<CollectionSeoTextProps>;
  SeoFaq: SeoFaqBlock;
} = {
  View: CollectionDetailPageView,
  FromUrl: CollectionDetailPageViewFromUrl,
  SeoText: CollectionSeoText,
  SeoFaq: SeoFaqSection,
};
const DEFAULT_CATEGORY_VIEW: ListingViewPair<CategoryListingViewProps> = {
  View: CategoryDetailPageView,
  FromUrl: CategoryDetailPageViewFromUrl,
};

/** Seconds a prerendered catalog page is served before it is rebuilt. */
export const CATALOG_REVALIDATE_SECONDS = 300;

/** `[page]` route param → page number; page 1 has its own address. */
export function routePage(value: string | undefined): number {
  const page = listingPageParam(value);
  if (page <= 1 || String(page) !== value) notFound();
  return page;
}

/**
 * Page 2+ of a listing must exist: past the last page it is a 404, not an empty page served as
 * a success (soft 404). When the page cannot be read at all, the request fails (ISR keeps the last
 * good copy) instead of publishing a page whose existence is unknown (UAE-G366).
 */
function requireListingPage(listing: ProductListResult | null, page: number): void {
  if (page <= 1) return;
  if (!listing) throw new Error(`Listing page ${page} could not be loaded`);
  if (page > listing.pagination.totalPages) notFound();
}

/**
 * Page 2+ is its own page for search engines: self-canonical, and its language alternates point
 * at the same page number in each language (not at page 1). Other markets' listings have their
 * own page counts, so page 2+ names no other market (UAE-G366).
 */
function withPageAlternates(
  metadata: Metadata,
  path: string,
  page: number,
  locale: ShopLocale,
  localeConfig: LocaleConfig,
): Metadata {
  if (page <= 1) return metadata;
  const own = catalogAlternates(path, locale, localeConfig);
  const paged = (href: string) => `${href}?page=${page}`;
  metadata.alternates = {
    ...metadata.alternates,
    canonical: paged(own.canonical),
    languages: Object.fromEntries(
      Object.entries(own.languages).map(([code, href]) => [code, paged(href)]),
    ),
  };
  return metadata;
}

/* ---------------------------------------------------------------- products */

export async function productsMetadata(page: number): Promise<Metadata> {
  const localeConfig = await serverLocaleConfig();
  const { locale, t } = await routeTranslator();
  const title = t("allProducts");
  const metadata = await pageMetadata({
    path: "/products",
    title: page > 1 ? t("listing.pageTitle", { title, page }) : title,
    listing: true,
  });
  if (page > 1) requireListingPage((await loadServerListing("products", "", page)).listing, page);
  return withPageAlternates(metadata, withLocalePrefix("/products", locale, localeConfig), page, locale, localeConfig);
}

export async function ProductsListing({
  page,
  view = DEFAULT_PRODUCTS_VIEW,
}: {
  page: number;
  /** The brand's client view (default: Swiss Arabian's). */
  view?: ListingViewPair<ProductsListingViewProps>;
}) {
  const { listing, zoneCode } = await loadServerListing("products", "", page);
  requireListingPage(listing, page);
  const props = { initialListing: listing, initialZoneCode: zoneCode };
  const { View, FromUrl } = view;
  return (
    <Suspense fallback={<View {...props} listingQuery={{ page }} />}>
      <FromUrl {...props} serverPage={page} />
    </Suspense>
  );
}

/* ------------------------------------------------------------- collections */

export async function collectionMetadata(slug: string, page: number): Promise<Metadata> {
  const localeConfig = await serverLocaleConfig();
  const { locale, collection, missing, listing } = await loadCatalogDocument("collection", slug, page);
  if (missing) notFound();
  requireListingPage(listing, page);
  const { t } = await routeTranslator();
  const handle = collection?.slug || slug;
  // SEO Management (a page for this address) wins, then the collection's own SEO fields.
  const { seo } = await loadPublishedPageSeo(`/collections/${handle}`);
  const title =
    seo?.title || collection?.seoTitle?.trim() || collection?.name || slug;
  const description =
    seo?.description ||
    collection?.seoDescription?.trim() ||
    collection?.description ||
    undefined;
  const path = canonicalCatalogPath(`/collections/${handle}`, locale, localeConfig);
  const metadata = applySeoOverrides(
    await catalogMetadata({
      locale,
      path,
      title: page > 1 ? t("listing.pageTitle", { title, page }) : title,
      description: description || undefined,
      image: collection?.image || null,
      listing: true,
    }),
    // Page 2+ keeps its own canonical below.
    page > 1 && seo ? { ...seo, canonicalUrl: undefined } : seo,
  );
  return withPageAlternates(metadata, path, page, locale, localeConfig);
}

export async function CollectionListing({
  slug,
  page,
  view = DEFAULT_COLLECTION_VIEW,
}: {
  slug: string;
  page: number;
  /** The brand's client view, SEO text and FAQ blocks (default: Swiss Arabian's). */
  view?: ListingViewPair<CollectionListingViewProps> & {
    SeoText: ComponentType<CollectionSeoTextProps>;
    SeoFaq: SeoFaqBlock;
  };
}) {
  const { View, FromUrl, SeoText, SeoFaq } = view;
  const localeConfig = await serverLocaleConfig();
  // Page 2+ included, so search engines get the product links without running JavaScript.
  const loaded = await loadCatalogDocument("collection", slug, page);
  const { locale, collection, listing, zoneCode } = loaded;
  // The collection does not exist in this market: a real 404, not a crash.
  if (loaded.missing) notFound();
  requireListingPage(listing, page);
  if (collection?.slug && collection.slug !== slug) {
    const target = `/collections/${collection.slug}`;
    await permanentPageRedirect(page > 1 ? `${target}?page=${page}` : target, locale, localeConfig);
  }
  const { t } = await routeTranslator();
  const handle = collection?.slug || slug;
  const path = canonicalCatalogPath(`/collections/${handle}`, locale, localeConfig);
  const name = collection?.name || slug;
  // Shopper text with `{deliveryDays}` / `{freeDeliveryThreshold}` filled from the market (B13-4).
  const tokens = await serverContentTokenValues(locale, zoneCode);
  const faq = page > 1 ? null : seoFaqView(fillContentData(collection?.faq, tokens), locale);
  const seoContent = fillContentData(collection?.seoContent, tokens);
  const props = {
    slug: handle,
    collection,
    initialListing: listing,
    initialZoneCode: zoneCode,
  };
  return (
    <>
      {(await pageJsonLd(`/collections/${handle}`)).map((data, index) => (
        <CatalogJsonLd key={`admin-${index}`} data={data} />
      ))}
      {listing?.products.length ? (
        <CatalogJsonLd
          data={itemListJsonLd(
            name,
            listing.products.map((p) =>
              withLocalePrefix(`/products/${p.slug}`, locale, localeConfig),
            ),
          )}
        />
      ) : null}
      <CatalogJsonLd
        data={breadcrumbJsonLd([
          { name: t("home"), url: withLocalePrefix("/", locale, localeConfig) },
          { name, url: path },
        ])}
      />
      <Suspense fallback={<View {...props} listingQuery={{ page, sort: COLLECTION_DEFAULT_SORT }} />}>
        <FromUrl {...props} serverPage={page} />
      </Suspense>
      {/* The collection's questions, shown and as FAQPage schema (SEO audit p19); first page only. */}
      {faq ? (
        <>
          <CatalogJsonLd data={faqPageJsonLd(faq.entries)} />
          <SeoFaq faq={faq} />
        </>
      ) : null}
      {/* Above the footer: this collection's SEO text, else the market's (one block only). */}
      <SeoText
        content={seoContent}
        fallbackLocale={locale}
      />
    </>
  );
}

/* -------------------------------------------------------------- categories */

export async function categoryMetadata(slug: string, page: number): Promise<Metadata> {
  const localeConfig = await serverLocaleConfig();
  const { locale, category, missing } = await loadCatalogDocument("category", slug);
  if (missing) notFound();
  if (page > 1) {
    requireListingPage((await loadServerListing("category", category?.slug || slug, page)).listing, page);
  }
  const { t } = await routeTranslator();
  const handle = category?.slug || slug;
  // SEO Management (a page for this address) wins, then the category's own SEO fields.
  const { seo } = await loadPublishedPageSeo(`/categories/${handle}`);
  const title =
    seo?.title || category?.seoTitle?.trim() || category?.name || slug;
  const path = canonicalCatalogPath(`/categories/${handle}`, locale, localeConfig);
  const metadata = applySeoOverrides(
    await catalogMetadata({
      locale,
      path,
      title: page > 1 ? t("listing.pageTitle", { title, page }) : title,
      description:
        seo?.description ||
        category?.seoDescription?.trim() ||
        category?.description ||
        undefined,
      image: seo?.ogImage || category?.image || null,
      listing: true,
    }),
    // Page 2+ keeps its own canonical below.
    page > 1 && seo ? { ...seo, canonicalUrl: undefined } : seo,
  );
  return withPageAlternates(metadata, path, page, locale, localeConfig);
}

export async function CategoryListing({
  slug,
  page,
  view = DEFAULT_CATEGORY_VIEW,
}: {
  slug: string;
  page: number;
  /** The brand's client view (default: Swiss Arabian's). */
  view?: ListingViewPair<CategoryListingViewProps>;
}) {
  const { View, FromUrl } = view;
  const localeConfig = await serverLocaleConfig();
  const { locale, category, missing } = await loadCatalogDocument("category", slug);
  if (missing) notFound();
  if (category?.slug && category.slug !== slug) {
    const target = `/categories/${category.slug}`;
    await permanentPageRedirect(page > 1 ? `${target}?page=${page}` : target, locale, localeConfig);
  }
  const { t } = await routeTranslator();
  const handle = category?.slug || slug;
  const { listing, zoneCode } = await loadServerListing("category", handle, page);
  requireListingPage(listing, page);
  const path = canonicalCatalogPath(`/categories/${handle}`, locale, localeConfig);
  const name = category?.name || slug;
  const props = {
    slug: handle,
    category,
    initialListing: listing,
    initialZoneCode: zoneCode,
  };
  return (
    <>
      <CatalogJsonLd
        data={breadcrumbJsonLd([
          { name: t("home"), url: withLocalePrefix("/", locale, localeConfig) },
          { name, url: path },
        ])}
      />
      <Suspense fallback={<View {...props} listingQuery={{ page }} />}>
        <FromUrl {...props} serverPage={page} />
      </Suspense>
    </>
  );
}
