import { cache } from "react";
import { shareImageFor } from "@/lib/seo/shareImage";
import { currentSiteHost } from "@/lib/site/currentSite";
import { storefrontLogo } from "@/lib/storefront/brand";
import type { Metadata } from "next";
import {
  loadBrandIdentityFor,
  namesBrand,
  type BrandIdentity,
} from "@/lib/seo/brandIdentity";
import {
  fetchCategoryBySlugOutcome,
  fetchCategoryProducts,
  fetchCollectionBySlugOutcome,
  fetchCollectionProducts,
  fetchProductBySlugOutcome,
  fetchProducts,
  isCatalogUnavailable,
} from "@/features/catalog/api/catalog.service";
import { fetchPublishedHome } from "@/features/cms/api/cmsContent.service";
import { fillServerTokens } from "@/features/cms/utils/serverContentTokens";
import type { CmsHomeResult } from "@/features/cms/types/cmsHome.types";
import type { ProductListResult } from "@/features/catalog/api/catalog.service";
import { COLLECTION_DEFAULT_SORT, collectionDefaultSort } from "@/features/catalog/types/catalogFacets";
import { ApiClientError } from "@/lib/api/apiError";
import type { StorefrontContextInput } from "@/lib/storefront/context";
import {
  catalogAlternates,
  withLocalePrefix,
} from "@/lib/i18n/localePath";
import type { LocaleConfig, ShopLocale } from "@/lib/i18n/locales";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { routeLocale } from "@/lib/i18n/routeLocale";
import {
  englishTranslator,
  getTranslator,
  type Translator,
} from "@/lib/i18n/messages";
import {
  loadServerMarkets,
  pageOwnMarketCode,
  resolveCatalogMarketFor,
} from "@/lib/seo/serverMarket";
import {
  buildMarketHreflang,
  catalogPathsFor,
  marketSites,
  siteContentLanguage,
  type MarketSite,
} from "@/lib/seo/marketAlternates";
import { servedLocaleConfig, type ServedLanguagesFor } from "@/lib/seo/servedLanguages";
import { marketContentLanguage } from "@/features/markets/utils/marketContentLanguage";

export { resolveCatalogMarketFor } from "@/lib/seo/serverMarket";

/**
 * The storefront's default market (this deployment's host) in the route's
 * language. Reads no request data, so catalog pages can be prerendered and
 * revalidated (ISR). A shopper who picked another market gets that market's
 * data from the browser (the client views compare `zoneCode`).
 */
export async function resolveServerCatalogMarket(locale?: ShopLocale) {
  return resolveCatalogMarketFor(locale ?? (await routeLocale()));
}

/**
 * Published homepage sections, loaded on the server so the first HTML already has
 * the homepage (search engines, no layout jump). Null when it can't load: the
 * browser then loads it as before.
 */
export async function loadServerHome(): Promise<{
  zoneCode: string;
  languageCode: string;
  data: CmsHomeResult;
} | null> {
  const { zoneCode, contentLanguage } = await resolveServerCatalogMarket();
  if (!zoneCode || !contentLanguage) return null;
  try {
    const data = await fetchPublishedHome({
      zoneCode,
      languageCode: contentLanguage,
    });
    return { zoneCode, languageCode: contentLanguage, data };
  } catch {
    return null;
  }
}

/**
 * First page of a collection for server rendering.
 * - `missing`: the API answered 404 — the collection does not exist in this
 *   market, so the page must respond 404 (not 500, not an empty 200).
 * - API unreachable / 5xx: thrown, so the error view (with retry) shows and
 *   ISR never caches a broken or "not found" page.
 * - Any other failure (4xx) leaves `listing` null: the page still renders and
 *   the client view loads the grid itself (and shows its own error state).
 */
async function loadInitialCollectionListing(
  slug: string,
  zoneCode: string,
  market: StorefrontContextInput,
  page = 1,
  sort = COLLECTION_DEFAULT_SORT,
): Promise<{ listing: ProductListResult | null; missing: boolean }> {
  try {
    const listing = await fetchCollectionProducts(
      slug,
      zoneCode,
      { page, limit: 24, sort },
      market,
    );
    return { listing, missing: false };
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return { listing: null, missing: true };
    }
    // API down / 5xx: the page errors (retry) rather than caching an empty
    // collection for the revalidate period.
    if (isCatalogUnavailable(error)) throw error;
    console.error("[catalog] collection listing prefetch failed", {
      slug,
      zoneCode,
      error: error instanceof Error ? error.message : String(error),
      requestId: error instanceof ApiClientError ? error.requestId : undefined,
    });
    return { listing: null, missing: false };
  }
}

export const loadCatalogDocument = cache(
  async (
    kind: "product" | "collection" | "category",
    slug: string,
    /** Collections: which page of products the server renders (?page=N). */
    listingPage = 1,
  ) => {
    const resolved = await resolveServerCatalogMarket();
    const empty = {
      product: null,
      collection: null,
      category: null,
      listing: null,
      missing: false,
    };
    if (!resolved.zoneCode) {
      return { ...resolved, ...empty };
    }
    // `{deliveryDays}` and the others in its texts, for the page, its metadata and structured data (ST-56).
    const filled = <T,>(document: T) => fillServerTokens(document, resolved.locale, resolved.zoneCode);
    if (kind === "product") {
      const { product, missing } = await fetchProductBySlugOutcome(
        slug,
        resolved.zoneCode,
        resolved.market,
      );
      return { ...resolved, ...empty, product: await filled(product), missing };
    }
    if (kind === "collection") {
      const [{ collection }, byPrice] = await Promise.all([
        fetchCollectionBySlugOutcome(slug, resolved.zoneCode, resolved.market),
        loadInitialCollectionListing(
          slug,
          resolved.zoneCode,
          resolved.market,
          listingPage,
        ),
      ]);
      // Few collections open in their own order, so the others keep loading both at once.
      const sort = collectionDefaultSort(collection);
      const initial =
        sort === COLLECTION_DEFAULT_SORT
          ? byPrice
          : await loadInitialCollectionListing(slug, resolved.zoneCode, resolved.market, listingPage, sort);
      return {
        ...resolved,
        ...empty,
        collection: await filled(collection),
        listing: initial.listing,
        missing: initial.missing && !collection,
      };
    }
    const { category, missing } = await fetchCategoryBySlugOutcome(
      slug,
      resolved.zoneCode,
      resolved.market,
    );
    return { ...resolved, ...empty, category: await filled(category), missing };
  },
);

/**
 * One page of "all products" or a category, rendered on the server so the HTML
 * search engines read already has the product links. Null when it can't load
 * (the browser then loads the products as before).
 */
export const loadServerListing = cache(
  async (
    kind: "products" | "category",
    slug: string,
    page: number,
  ): Promise<{ listing: ProductListResult | null; zoneCode: string }> => {
    const resolved = await resolveServerCatalogMarket();
    if (!resolved.zoneCode) return { listing: null, zoneCode: "" };
    const options = { page: Math.max(1, page || 1), limit: 24 };
    try {
      const listing =
        kind === "products"
          ? await fetchProducts(resolved.zoneCode, options, resolved.market)
          : await fetchCategoryProducts(
              slug,
              resolved.zoneCode,
              options,
              resolved.market,
            );
      return { listing, zoneCode: resolved.zoneCode };
    } catch {
      return { listing: null, zoneCode: resolved.zoneCode };
    }
  },
);

export async function catalogRequestMarket() {
  return resolveServerCatalogMarket();
}

/** Brand identity for the request's market and language (SEO Management). */
export async function loadRequestBrandIdentity(locale?: ShopLocale): Promise<BrandIdentity> {
  const resolvedLocale = locale ?? (await routeLocale());
  const { zoneCode } = await resolveServerCatalogMarket(resolvedLocale);
  return loadBrandIdentityFor(resolvedLocale, zoneCode);
}

/** `og:locale` from the shopper's language and the market's country ("ar_QA"). */
export function openGraphLocale(
  language: string,
  countryCode?: string | null,
): string {
  const lang = language.toLowerCase().split(/[-_]/)[0] || "en";
  const country = countryCode?.trim().toUpperCase();
  return country ? `${lang}_${country}` : lang;
}

export type CatalogMetadataInput = {
  locale: ShopLocale;
  path: string;
  title: string;
  description?: string;
  /** Share image (product main image / collection banner). */
  image?: string | null;
  /**
   * "product": the product page writes og:type=product and its price itself
   * (Next has no product type). Every other page is og:type=website (as Shopify).
   */
  ogType?: "website" | "product";
  /**
   * A product listing (all products, a collection, a category). Without its
   * own description it gets a short one naming the listing and the brand, so
   * search results never show a blank or random snippet.
   */
  listing?: boolean;
  /**
   * For a page the admin publishes per language (homepage, text pages): which languages serve
   * it. hreflang and Open Graph then name only those (UAE-G179). Omitted: every language.
   */
  servedLanguages?: ServedLanguagesFor;
  /**
   * The page exists in its own language only (a Journal post is written in one language): no
   * hreflang to the market's other languages or other markets, whose addresses would 404, and no
   * Open Graph alternate locales. The canonical stays (UAE-G371).
   */
  singleLanguage?: boolean;
};

const META_DESCRIPTION_MAX = 160;

/** Plain text for a meta description: HTML tags removed, spaces collapsed, cut at a word near 160 characters. */
export function metaDescriptionText(raw: string | null | undefined): string | undefined {
  const text = (raw ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return undefined;
  if (text.length <= META_DESCRIPTION_MAX) return text;
  const cut = text.slice(0, META_DESCRIPTION_MAX - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 100 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

/** Default description for a listing page, in the page's language (`listing.metaDescription`). */
export function listingMetaDescription(t: Translator, title: string, brandName: string): string {
  return t("listing.metaDescription", { title, brand: brandName });
}

/** Page metadata for the request's market, named after its brand identity. */
export async function catalogMetadata(
  input: CatalogMetadataInput,
): Promise<Metadata> {
  const { zoneCode, market, languages: marketLanguageRows } = await resolveServerCatalogMarket(input.locale);
  const brand = await loadBrandIdentityFor(input.locale, zoneCode);
  const marketConfig = await serverLocaleConfig();
  // The languages this page is published in, on this website (default always).
  const ownServed = input.servedLanguages
    ? await input.servedLanguages({
        zoneCode,
        host: null,
        languages: marketConfig.locales,
        contentLanguage: (code) => marketContentLanguage(marketLanguageRows, code) ?? code,
      })
    : null;
  const metadata = buildCatalogMetadata(input, {
    brand,
    countryCode: "countryCode" in market ? market.countryCode : null,
    host: await currentSiteHost(),
    t: await getTranslator(input.locale),
    localeConfig: servedLocaleConfig(marketConfig, ownServed),
  });
  if (input.singleLanguage) {
    metadata.alternates = { canonical: metadata.alternates?.canonical };
    metadata.openGraph = { ...metadata.openGraph, alternateLocale: [] };
    return metadata;
  }
  // On a market website: hreflang across the brand's market websites.
  const languages = await crossMarketLanguages(input.path, input.servedLanguages, ownServed);
  if (languages) metadata.alternates = { ...metadata.alternates, languages };
  return metadata;
}

/** hreflang across market websites for this page, or null (language-only alternates stay). */
async function crossMarketLanguages(
  path: string,
  servedLanguages?: ServedLanguagesFor,
  ownServed?: readonly string[] | null,
): Promise<Record<string, string> | null> {
  const list = await loadServerMarkets();
  // A market website's market, or the market of a page under `/~CODE` on the shared address.
  const ownZoneCode = await pageOwnMarketCode();
  if (!ownZoneCode) return null;
  const sites = marketSites(list);
  if (sites.length < 2) return null;
  return buildMarketHreflang({
    path,
    ownZoneCode,
    defaultZoneCode: list?.brandDefaultMarketCode ?? null,
    sites,
    catalogPaths: await catalogPathsFor(sites, ownZoneCode, path),
    servedLanguages: servedLanguages
      ? await servedLanguagesPerSite(sites, ownZoneCode, servedLanguages, ownServed ?? null)
      : undefined,
  });
}

/** Each market website's languages serving the page (the own website's already known). */
export async function servedLanguagesPerSite(
  sites: MarketSite[],
  ownZoneCode: string,
  servedLanguages: ServedLanguagesFor,
  ownServed: readonly string[] | null,
): Promise<Map<string, readonly string[] | null>> {
  return new Map(
    await Promise.all(
      sites.map(async (site) => [
        site.zoneCode,
        site.zoneCode === ownZoneCode
          ? ownServed
          : await servedLanguages({
              zoneCode: site.zoneCode,
              host: site.host,
              languages: site.languages,
              contentLanguage: (code) => siteContentLanguage(site, code),
            }),
      ] as const),
    ),
  );
}

export function buildCatalogMetadata(
  input: CatalogMetadataInput,
  context: {
    brand: Pick<BrandIdentity, "name" | "names"> &
      Partial<Pick<BrandIdentity, "shareImage" | "logo">>;
    countryCode?: string | null;
    /** The page's address, for its brand's logo (default: this deployment's brand). */
    host?: string | null;
    /** Wording in the page's language (default listing description). */
    t?: Translator;
    /** The market's languages (hreflang, Open Graph alternates). */
    localeConfig: LocaleConfig;
  },
): Metadata {
  const alternates = catalogAlternates(input.path, input.locale, context.localeConfig);
  // Link previews: the page's own image, else the market's default share
  // image (Shopify: Preferences → social sharing image), else the brand logo.
  // Served as a JPEG at a fixed size (see shareImage.ts). Alt text: the title.
  const shape = input.ogType === "product" ? "square" : "wide";
  // First image that exists wins; it is converted when it is on our hosts,
  // else used as it is (a page's own image always beats the logo).
  const source = [
    input.image,
    context.brand.shareImage,
    context.brand.logo,
    storefrontLogo(context.host).src,
  ]
    .map((src) => src?.trim())
    .find((src): src is string => Boolean(src));
  const images = source
    ? [
        shareImageFor(source, shape, input.title) ?? {
          url: source,
          alt: input.title,
        },
      ]
    : undefined;
  const otherLocales = context.localeConfig.locales.filter((code) => code !== input.locale);
  const description =
    metaDescriptionText(input.description) ??
    (input.listing
      ? listingMetaDescription(context.t ?? englishTranslator, input.title, context.brand.name)
      : undefined);
  return {
    // Imported SEO titles often name the brand already ("… | Swiss Arabian UAE"):
    // the site suffix is not added a second time (any language of the name).
    title: namesBrand(input.title, context.brand.names)
      ? { absolute: input.title }
      : input.title,
    description,
    alternates,
    openGraph: {
      ...(input.ogType === "product" ? {} : { type: "website" as const }),
      title: input.title,
      description,
      url: alternates.canonical,
      siteName: context.brand.name,
      locale: openGraphLocale(input.locale, context.countryCode),
      // The same page exists in the other languages (hreflang twins for social apps).
      alternateLocale: otherLocales.map((code) => openGraphLocale(code, context.countryCode)),
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: input.title,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  };
}

export function canonicalCatalogPath(pathname: string, locale: ShopLocale, config: LocaleConfig) {
  return withLocalePrefix(pathname, locale, config);
}
