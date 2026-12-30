import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { answerText } from "@/features/seo-faq/seoFaqText";
import { NOT_RETURNABLE, returnPromise } from "@/features/afterSales/utils/returnPromise";
import { getTranslator } from "@/lib/i18n/messages";
import { type ShopLocale, withLocalePrefix } from "@/lib/i18n/localePath";
import type { OpeningHoursSpecification } from "@/lib/seo/openingHours";
import { absoluteUrl, requestOrigin, requestSiteBase } from "@/lib/seo/requestOrigin";
import { toDecimalString } from "@/lib/format/money";

/** Page addresses: on the market's own base (`/~KWT` on the shared address). */
const PAGE_URL_KEYS = new Set(["url", "item", "@id"]);
/** Files: on the website's origin. */
const FILE_URL_KEYS = new Set(["image", "logo"]);

/** One id per page for the store's Organization, so products can name it as seller. */
export const ORGANIZATION_ID = "/#organization";
export const WEBSITE_ID = "/#website";

/** JSON-LD text: no HTML, no escaped "\n" left over from imports, single spaces. */
export function plainSchemaText(value: string | null | undefined): string | undefined {
  const text = (value ?? "")
    .replace(/\\[nrt]/g, " ")
    // A non-breaking space saved with the wrong encoding shows as "Â ".
    .replace(/Â(?=[\s ])/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text || undefined;
}

/**
 * Site paths in url/item/@id fields become absolute addresses of this market's pages
 * (`base`: the origin, plus `/~KWT` for a market the shared address serves);
 * image/logo paths become absolute files on the website's origin.
 */
export function absolutizeJsonLd(
  value: unknown,
  origin: string | null,
  key = "",
  base: string | null = origin,
): unknown {
  if (typeof value === "string") {
    if (PAGE_URL_KEYS.has(key)) return absoluteUrl(base, value);
    return FILE_URL_KEYS.has(key) ? absoluteUrl(origin, value) : value;
  }
  if (Array.isArray(value)) return value.map((v) => absolutizeJsonLd(v, origin, key, base));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, absolutizeJsonLd(v, origin, k, base)]),
    );
  }
  return value;
}

export async function CatalogJsonLd({ data }: { data: Record<string, unknown> }) {
  const origin = await requestOrigin();
  const base = await requestSiteBase();
  const json = JSON.stringify(absolutizeJsonLd(data, origin, "", base)).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function productJsonLd(input: {
  name: string;
  description?: string;
  sku?: string;
  url: string;
  image?: string | null;
  images?: string[];
  brand?: string | null;
  price?: number | null;
  currency?: string | null;
  inStock?: boolean | null;
  rating?: { average: number; count: number } | null;
  /** The store selling it (market site name); linked to the home page Organization. */
  seller?: string | null;
  /** Market delivery promise: only real values are written, nothing is guessed. */
  shipping?: {
    country?: string | null;
    fee?: string | number | null;
    /** Priced by weight: the most it can cost, written as a highest amount instead of `fee`. */
    highestFee?: string | null;
    freeFrom?: string | number | null;
    minDays?: number | null;
    maxDays?: number | null;
  } | null;
  /** The market's returns policy today (Settings → After-sales); left out when unknown. */
  returnPolicy?: MarketReturnTerms | null;
  /** The market takes no returns of this product. */
  notReturnable?: boolean;
  /** Shown facts such as fragrance notes and size (schema.org PropertyValue). */
  properties?: Array<{ name: string; value: string | null | undefined }>;
  /** Approved customer reviews shown on the page (newest first). */
  reviews?: Array<{
    rating: number;
    /** The reviewer's shown name; the page passes its own word ("Customer") in its language when there is none. */
    author: string;
    title?: string | null;
    body?: string | null;
    /** The language of its words, when known. */
    inLanguage?: string | null;
    date?: string | null;
  }>;
  inLanguage?: string;
}) {
  const images = [...new Set([input.image, ...(input.images ?? [])].filter(Boolean))] as string[];
  const hasPrice = input.price != null && Number.isFinite(input.price) && Boolean(input.currency);
  const properties = (input.properties ?? [])
    .map((p) => ({ name: p.name, value: plainSchemaText(p.value) }))
    .filter((p) => p.value);
  const reviews = (input.reviews ?? [])
    .filter((r) => Number.isFinite(r.rating) && r.rating > 0 && plainSchemaText(r.body ?? r.title))
    .slice(0, 5);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${input.url}#product`,
    name: input.name,
    description: plainSchemaText(input.description),
    sku: input.sku,
    url: input.url,
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    image: images.length ? images : undefined,
    // The product's own brand, else the store's brand (SEO Management → Brand identity).
    brand: input.brand?.trim() ? { "@type": "Brand", name: input.brand.trim() } : undefined,
    additionalProperty: properties.length
      ? properties.map((p) => ({ "@type": "PropertyValue", name: p.name, value: p.value }))
      : undefined,
    // Price, stock, seller and delivery: what Google shows in results and Shopping.
    offers: hasPrice
      ? {
          "@type": "Offer",
          url: input.url,
          ...(input.sku ? { sku: input.sku } : {}),
          price: toDecimalString(input.price!, input.currency),
          priceCurrency: input.currency,
          availability:
            input.inStock === false
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          ...(input.seller?.trim()
            ? { seller: { "@type": "Organization", "@id": ORGANIZATION_ID, name: input.seller.trim() } }
            : {}),
          shippingDetails: offerShippingDetails(input.shipping, input.price!, input.currency!),
          hasMerchantReturnPolicy: merchantReturnPolicy(input.returnPolicy, input.shipping?.country, input.notReturnable),
        }
      : undefined,
    aggregateRating:
      input.rating && input.rating.count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: Number(input.rating.average.toFixed(2)),
            reviewCount: input.rating.count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
    review: reviews.length
      ? reviews.map((r) => ({
          "@type": "Review",
          reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          author: { "@type": "Person", name: r.author.trim() },
          ...(r.title?.trim() ? { name: plainSchemaText(r.title) } : {}),
          ...(plainSchemaText(r.body) ? { reviewBody: plainSchemaText(r.body) } : {}),
          ...(r.inLanguage ? { inLanguage: r.inLanguage } : {}),
          ...(r.date ? { datePublished: r.date.slice(0, 10) } : {}),
        }))
      : undefined,
  };
}

/**
 * schema.org OfferShippingDetails from the market's default delivery method.
 * Left out when the fee or the country is unknown (Google rejects partial data).
 */
export function offerShippingDetails(
  shipping: Parameters<typeof productJsonLd>[0]["shipping"],
  price: number,
  currency: string,
) {
  const country = shipping?.country?.trim().toUpperCase();
  const byWeight = shipping?.highestFee != null;
  const amount = shipping?.highestFee ?? shipping?.fee;
  const fee = amount == null ? NaN : Number(amount);
  if (!country || !Number.isFinite(fee)) return undefined;
  const freeFrom = shipping?.freeFrom == null ? NaN : Number(shipping.freeFrom);
  // This product alone already reaches free delivery → its delivery costs nothing.
  const rate = Number.isFinite(freeFrom) && price >= freeFrom ? 0 : fee;
  const min = shipping?.minDays;
  const max = shipping?.maxDays ?? min;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      [byWeight && rate > 0 ? "maxValue" : "value"]: toDecimalString(rate, currency),
      currency,
    },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: country },
    ...(min != null && max != null
      ? {
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            transitTime: { "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" },
          },
        }
      : {}),
  };
}

/** What the product schema needs from a market's returns policy (`GET /storefront/returns/policy/:zone`). */
export type MarketReturnTerms = {
  returnsEnabled: boolean;
  returnWindowDays: number;
  currencyCode: string | null;
  items: Array<{ key: string; variant: string; values: Record<string, string | number> }>;
};

/**
 * schema.org MerchantReturnPolicy from the market's after-sales settings: the
 * same rules the returns policy page and the return form use. Left out when the
 * country or the policy is unknown (nothing is guessed).
 */
export function merchantReturnPolicy(
  policy: MarketReturnTerms | null | undefined,
  countryCode: string | null | undefined,
  notReturnable = false,
) {
  const country = countryCode?.trim().toUpperCase();
  if (!policy || !country) return undefined;
  // The same promise the product page shows (D128): one rule for the page and its structured data.
  const promise = returnPromise(policy, notReturnable);
  if (!policy.returnsEnabled || promise === NOT_RETURNABLE) {
    return {
      "@type": "MerchantReturnPolicy",
      applicableCountry: country,
      returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    };
  }
  if (!promise) return undefined;
  const days = promise.days;
  const item = (key: string) => policy.items.find((i) => i.key === key);
  const shippingFee = item("RETURN_SHIPPING_FEE");
  const feeAmount = Number(shippingFee?.values.amount);
  // A fee charged on every return; one waived only when it is our fault is still charged to most returns.
  const charged = shippingFee && shippingFee.variant !== "FREE" && Number.isFinite(feeAmount) && feeAmount > 0;
  const currency = String(shippingFee?.values.currencyCode || policy.currencyCode || "");
  const restockingPercent = Number(item("RESTOCKING_FEE")?.values.percent);
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: country,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: days,
    returnMethod: "https://schema.org/ReturnByMail",
    ...(charged && currency
      ? {
          returnFees: "https://schema.org/ReturnShippingFees",
          returnShippingFeesAmount: { "@type": "MonetaryAmount", value: toDecimalString(feeAmount, currency), currency },
        }
      : shippingFee?.variant === "FREE"
        ? { returnFees: "https://schema.org/FreeReturn" }
        : {}),
    ...(Number.isFinite(restockingPercent) && restockingPercent > 0 ? { restockingFee: restockingPercent } : {}),
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Products shown on a collection page, in order (first page). */
export function itemListJsonLd(name: string, urls: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: urls.map((url, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url,
    })),
  };
}

/** Home › page, for a page directly under the home page (site pages, FAQ, store list …). */
export async function pageBreadcrumbJsonLd(
  locale: ShopLocale,
  page: { name: string; path: string },
) {
  const localeConfig = await serverLocaleConfig();
  const t = await getTranslator(locale);
  return breadcrumbJsonLd([
    { name: t("home"), url: withLocalePrefix("/", locale, localeConfig) },
    { name: page.name, url: withLocalePrefix(page.path, locale, localeConfig) },
  ]);
}

/** Questions and answers shown on the page, as plain text (Google: FAQPage). */
export function faqPageJsonLd(entries: ReadonlyArray<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      // Rich answers are given as plain text (what the page shows, without markup).
      acceptedAnswer: { "@type": "Answer", text: answerText(entry.answer) },
    })),
  };
}

export type StoreJsonLdInput = {
  /** Stable id within the page, used for the store's `@id` (`<url>#store-<id>`). */
  id: string;
  name: string;
  /** The page that lists the store. */
  url: string;
  /** Full address as shown on the page. */
  streetAddress?: string | null;
  addressLocality?: string | null;
  /** ISO country code of the market, e.g. "AE". */
  addressCountry?: string | null;
  telephone?: string | null;
  geo?: { latitude: number; longitude: number } | null;
  openingHours?: OpeningHoursSpecification[] | null;
};

/**
 * One physical shop (schema.org Store, a LocalBusiness) — only the fields the
 * page actually shows; missing ones are left out, never guessed.
 */
export function storeJsonLd(store: StoreJsonLdInput, brandName?: string | null) {
  const hasAddress = Boolean(store.streetAddress?.trim() || store.addressLocality?.trim());
  const geo =
    store.geo && Number.isFinite(store.geo.latitude) && Number.isFinite(store.geo.longitude)
      ? store.geo
      : null;
  return {
    "@type": "Store",
    "@id": `${store.url}#store-${store.id}`,
    name: store.name,
    url: store.url,
    address: hasAddress
      ? {
          "@type": "PostalAddress",
          streetAddress: store.streetAddress?.trim() || undefined,
          addressLocality: store.addressLocality?.trim() || undefined,
          addressCountry: store.addressCountry?.trim() || undefined,
        }
      : undefined,
    geo: geo
      ? { "@type": "GeoCoordinates", latitude: geo.latitude, longitude: geo.longitude }
      : undefined,
    telephone: store.telephone?.trim() || undefined,
    openingHoursSpecification: store.openingHours?.length ? store.openingHours : undefined,
    parentOrganization: brandName?.trim()
      ? { "@type": "Organization", name: brandName.trim() }
      : undefined,
  };
}

/** Every shop on a store-list page, as one graph. */
export function storesJsonLd(stores: StoreJsonLdInput[], brandName?: string | null) {
  return {
    "@context": "https://schema.org",
    "@graph": stores.map((store) => storeJsonLd(store, brandName)),
  };
}
