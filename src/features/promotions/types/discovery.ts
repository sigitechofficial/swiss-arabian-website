import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { NO_DESTINATION, readOfferDestination, type OfferDestination } from "./offerDestination";
import { formatMarketDate } from "@/lib/format/marketDate";
import { intlLocale } from "@/lib/i18n/locales";

export type DiscoveryOffer = {
  campaignId: string;
  campaignCode: string;
  mechanic: string;
  publicTitle: string;
  badge: string;
  shortMessage: string;
  benefitSummary: string;
  qualificationSummary: string;
  activationType: string;
  /**
   * The largest percentage off this offer gives ("40"), or null when it is not a
   * percentage. Older servers leave it out.
   */
  percentOff?: string | null;
  presentationState: string;
  shopOfferAvailable: boolean;
  shopOfferPath: string | null;
  /** Where this offer sends the shopper (O4); every surface links only here. */
  destination: OfferDestination;
  detailsAvailable: boolean;
  marketCode: string;
  currencyCode: string | null;
  /** When the offer ends in the market (ISO), from its own schedule there; null = no end date. */
  endsAt: string | null;
  groups: Array<{ name: string; quantity: number }>;
  lines: string[];
  details: {
    whatYouGet: string;
    howToQualify: string;
    restrictions: string[];
    ctaLabel: string | null;
  };
};

export type DiscoveryChromeName =
  | "viewDetails"
  | "close"
  | "viewAll"
  | "whatYouGet"
  | "howToQualify"
  | "restrictions"
  | "loading"
  | "unavailable";

/** The offer panels' texts, in the page's language. */
export type DiscoveryChrome = Record<DiscoveryChromeName, string>;

/** The texts the server sent (an admin's own wording); a missing one is worded by the page. */
export type DiscoveryServerChrome = Partial<DiscoveryChrome>;

/** The page's own wording for a text the server left out. */
const CHROME_KEYS: Record<DiscoveryChromeName, MessageKey> = {
  viewDetails: "promo.chrome.viewDetails",
  close: "promo.close",
  viewAll: "promo.chrome.viewAll",
  whatYouGet: "promo.details.whatYouGet",
  howToQualify: "promo.details.howToQualify",
  restrictions: "promo.details.restrictions",
  loading: "loadingLabel.page",
  unavailable: "promo.chrome.unavailable",
};

/** The server's texts, each missing one in the language of `t`. */
export function discoveryChrome(server: DiscoveryServerChrome | undefined, t: Translator): DiscoveryChrome {
  return Object.fromEntries(
    (Object.keys(CHROME_KEYS) as DiscoveryChromeName[]).map((name) => [name, server?.[name] || t(CHROME_KEYS[name])]),
  ) as DiscoveryChrome;
}

export type PromotionDiscovery = {
  brandCode: string | null;
  marketCode: string | null;
  currencyCode: string | null;
  locale: string;
  entryLabel: string | null;
  offers: DiscoveryOffer[];
  primaryOffer: DiscoveryOffer | null;
  secondaryOffers: DiscoveryOffer[];
  unlockedBenefits: Array<{ campaignCode: string; message: string }>;
  nextBestAction: { campaignCode: string; message: string; path: string | null } | null;
  tiles: DiscoveryOffer[];
  /** The market's time zone, to show `endsAt` as the shopper's local date; null = unknown. */
  timeZone: string | null;
  chrome: DiscoveryServerChrome;
  /**
   * The offer line under a product card's price, one per product, as the shop writes it with its
   * condition or code ("Buy 3, 15% off", "20% off with code WINTER10"). `percent` is the
   * percentage the line names, or null.
   */
  productBadges: Array<{
    productId: string;
    campaignCode: string;
    badge: string;
    percent: number | null;
    publicTitle: string;
    /** How the card shows it (admin "On product cards"): the line under the price, a tag or a ribbon. Older servers: the line. */
    cardStyle?: OfferCardStyle;
    /** The photo corner for a tag or ribbon: the reading start (default) or end. */
    cardCorner?: OfferCardCorner;
    /**
     * Contract C5 (optional): the price after the best automatic product discount with no
     * condition (decimal, market currency); null when there is none. Older servers leave it out.
     */
    promoPrice?: number | null;
  }>;
  /**
   * Contract C5 final: one row per requested product. `promoPrice` is the price after the best
   * automatic product discount with no condition, or null. Older servers leave the list out.
   */
  productPromoPrices?: Array<{
    productId: string;
    price: number | null;
    promoPrice: number | null;
    campaignCode: string | null;
  }>;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** A valid ISO instant, else null. */
function isoDate(value: unknown): string | null {
  const raw = text(value);
  return raw && !Number.isNaN(new Date(raw).getTime()) ? raw : null;
}

function offer(value: unknown): DiscoveryOffer | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const code = text(row.campaignCode);
  const title = text(row.publicTitle);
  if (!code || !title) return null;
  const details = row.details && typeof row.details === "object" && !Array.isArray(row.details)
    ? (row.details as Record<string, unknown>)
    : {};
  const groups = Array.isArray(row.groups)
    ? row.groups.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const name = text((item as { name?: unknown }).name);
        if (!name) return [];
        const quantity = Number((item as { quantity?: unknown }).quantity);
        return [{ name, quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1 }];
      })
    : [];
  const lines = Array.isArray(row.lines)
    ? row.lines.map((item) => text(item)).filter(Boolean)
    : [];
  return {
    campaignId: text(row.campaignId),
    campaignCode: code,
    mechanic: text(row.mechanic),
    publicTitle: title,
    badge: text(row.badge),
    shortMessage: text(row.shortMessage),
    benefitSummary: text(row.benefitSummary),
    qualificationSummary: text(row.qualificationSummary),
    activationType: text(row.activationType),
    percentOff: text(row.percentOff) || null,
    presentationState: text(row.presentationState),
    shopOfferAvailable: row.shopOfferAvailable === true,
    shopOfferPath: text(row.shopOfferPath) || null,
    destination: readOfferDestination(row.destination, row) ?? NO_DESTINATION,
    detailsAvailable: row.detailsAvailable !== false,
    marketCode: text(row.marketCode),
    currencyCode: text(row.currencyCode) || null,
    endsAt: isoDate(row.endsAt),
    groups,
    lines,
    details: {
      whatYouGet: text(details.whatYouGet),
      howToQualify: text(details.howToQualify),
      restrictions: Array.isArray(details.restrictions)
        ? details.restrictions.map((item) => text(item)).filter(Boolean)
        : [],
      ctaLabel: text(details.ctaLabel) || null,
    },
  };
}

export function emptyDiscovery(): PromotionDiscovery {
  return {
    brandCode: null,
    marketCode: null,
    currencyCode: null,
    locale: "en",
    entryLabel: null,
    offers: [],
    primaryOffer: null,
    secondaryOffers: [],
    unlockedBenefits: [],
    nextBestAction: null,
    tiles: [],
    timeZone: null,
    chrome: {},
    productBadges: [],
    productPromoPrices: [],
  };
}

function chromeFrom(value: unknown): DiscoveryServerChrome {
  const row = value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
  const own: DiscoveryServerChrome = {};
  for (const name of Object.keys(CHROME_KEYS) as DiscoveryChromeName[]) {
    const value = text(row[name]);
    if (value) own[name] = value;
  }
  return own;
}

export function readPromotionDiscovery(raw: unknown): PromotionDiscovery {
  const data = raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
  const offers = Array.isArray(data.offers) ? data.offers.flatMap((item) => {
    const parsed = offer(item);
    return parsed ? [parsed] : [];
  }) : [];
  const tiles = Array.isArray(data.tiles) ? data.tiles.flatMap((item) => {
    const parsed = offer(item);
    return parsed ? [parsed] : [];
  }) : [];
  const productBadges = Array.isArray(data.productBadges)
    ? data.productBadges.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Record<string, unknown>;
        const productId = text(row.productId);
        const badge = text(row.badge);
        const promoPrice = positiveNumber(row.promoPrice);
        if (!productId || (!badge && promoPrice == null)) return [];
        return [{
          productId,
          campaignCode: text(row.campaignCode),
          badge,
          percent: positiveNumber(row.percent),
          publicTitle: text(row.publicTitle),
          cardStyle: (["LINE", "TAG", "RIBBON"] as const).find((style) => style === row.cardStyle) ?? "LINE",
          cardCorner: (["START", "END"] as const).find((corner) => corner === row.cardCorner) ?? "START",
          promoPrice,
        }];
      })
    : [];
  const productPromoPrices = Array.isArray(data.productPromoPrices)
    ? data.productPromoPrices.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Record<string, unknown>;
        const productId = text(row.productId);
        if (!productId) return [];
        return [{
          productId,
          price: positiveNumber(row.price),
          promoPrice: positiveNumber(row.promoPrice),
          campaignCode: text(row.campaignCode) || null,
        }];
      })
    : [];
  return {
    brandCode: text(data.brandCode) || null,
    marketCode: text(data.marketCode) || null,
    currencyCode: text(data.currencyCode) || null,
    locale: text(data.locale) || "en",
    entryLabel: text(data.entryLabel) || null,
    offers,
    primaryOffer: offer(data.primaryOffer),
    secondaryOffers: Array.isArray(data.secondaryOffers)
      ? data.secondaryOffers.flatMap((item) => {
          const parsed = offer(item);
          return parsed ? [parsed] : [];
        })
      : offers.slice(1),
    unlockedBenefits: Array.isArray(data.unlockedBenefits)
      ? data.unlockedBenefits.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const message = text((item as { message?: unknown }).message);
          if (!message) return [];
          return [{
            campaignCode: text((item as { campaignCode?: unknown }).campaignCode),
            message,
          }];
        })
      : [],
    nextBestAction: data.nextBestAction && typeof data.nextBestAction === "object"
      ? {
          campaignCode: text((data.nextBestAction as { campaignCode?: unknown }).campaignCode),
          message: text((data.nextBestAction as { message?: unknown }).message),
          path: text((data.nextBestAction as { path?: unknown }).path) || null,
        }
      : null,
    tiles,
    timeZone: validTimeZone(text(data.timeZone)),
    chrome: chromeFrom(data.chrome),
    productBadges,
    productPromoPrices,
  };
}

/** The offer line of one product card: the shop's words, the percentage they name, the title. */
/** How a product card shows an offer (admin "On product cards", owner 2027-01-01). */
export type OfferCardStyle = "LINE" | "TAG" | "RIBBON";
/** Which top corner of the photo a tag or ribbon takes (admin "Corner"). */
export type OfferCardCorner = "START" | "END";

export type ProductOfferLine = {
  badge: string;
  style?: OfferCardStyle;
  corner?: OfferCardCorner;
  title: string;
  percent: number | null;
  /** Contract C5: the price after an unconditional automatic discount, or null. */
  promoPrice: number | null;
};

/** An IANA time zone the browser knows, else null (dates then use the page's market zone). */
function validTimeZone(zone: string): string | null {
  if (!zone) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    return null;
  }
}

/**
 * The day an offer ends, in the market's clock ("7 December"), for "Ends 7 December" on the
 * product page and in the bag (UAE-G103). Null when the offer has no end date.
 */
export function offerEndDay(endsAt: string | null, timeZone: string, locale: string): string | null {
  return formatMarketDate(endsAt, intlLocale(locale), timeZone, { day: "numeric", month: "long" }) || null;
}

export function badgeForProduct(
  discovery: PromotionDiscovery | null | undefined,
  productId: string | null | undefined,
): ProductOfferLine | null {
  if (!discovery || !productId) return null;
  const row = discovery.productBadges.find((item) => item.productId === productId);
  if (!row) return null;
  return {
    badge: row.badge,
    style: row.cardStyle ?? "LINE",
    corner: row.cardCorner ?? "START",
    title: row.publicTitle,
    percent: row.percent,
    promoPrice: promoPriceForProduct(discovery, productId),
  };
}

/**
 * Contract C5 (gap 37): a product's price after an automatic discount with no condition, from
 * `productPromoPrices`, else from its `productBadges` row. Null when the server sent none.
 */
export function promoPriceForProduct(
  discovery: PromotionDiscovery | null | undefined,
  productId: string | null | undefined,
): number | null {
  if (!discovery || !productId) return null;
  const priced = (discovery.productPromoPrices ?? []).find((item) => item.productId === productId);
  if (priced) return priced.promoPrice;
  return discovery.productBadges.find((item) => item.productId === productId)?.promoPrice ?? null;
}

/** A product's automatic-discount price with the percentage its offer names (null: no plain percentage). */
/**
 * One product's automatic-discount answer: its promo price (null when the offer has a condition, such
 * as "Buy 3") and its offer line, so a card that asks for its price learns its offer from the same
 * batched request (Sapil cards, owner 2026-12-30: "any sale going on").
 */
export type ProductPromo = {
  price: number | null;
  percent: number | null;
  offer: { badge: string; title: string | null; percent: number | null } | null;
};

export function promoForProduct(
  discovery: PromotionDiscovery | null | undefined,
  productId: string | null | undefined,
): ProductPromo | null {
  const price = promoPriceForProduct(discovery, productId);
  const row = productId ? discovery?.productBadges.find((item) => item.productId === productId) : undefined;
  const badge = row?.badge?.trim() ? row.badge : null;
  if (price == null && !badge) return null;
  return {
    price,
    percent: row?.percent ?? null,
    offer: badge ? { badge, title: row?.publicTitle || null, percent: row?.percent ?? null } : null,
  };
}

/**
 * What a product card shows from its list's discovery: its offer line (with the offer's name). The
 * card's PRICE is not here: every price reads it itself through `useProductDisplayPrice` (D56).
 */
export type CardOffer = {
  promotionBadge: string | null;
  promotionLabel: string | null;
  /** The percentage the line names; the card leaves the line off when its corner already says it. */
  promotionPercent?: number | null;
  /** Where the card shows it: the line under the price (default), a tag or a ribbon on the photo. */
  promotionStyle?: OfferCardStyle;
  /** The photo corner for a tag or ribbon. */
  promotionCorner?: OfferCardCorner;
};

/** A card's offer facts; empty badge rows (a promo price only) give no offer line. */
export function cardOfferFor(
  discovery: PromotionDiscovery | null | undefined,
  productId: string | null | undefined,
): CardOffer {
  const line = badgeForProduct(discovery, productId);
  return {
    promotionBadge: line?.badge || null,
    promotionLabel: line?.title || null,
    promotionPercent: line?.percent ?? null,
    promotionStyle: line?.style ?? "LINE",
    promotionCorner: line?.corner ?? "START",
  };
}

/**
 * The offer line a product card shows under its price, or null. A card on a compare-at sale shows
 * the sale's percentage on its photo; an offer line naming a different percentage is left off, so a
 * card never shows two different percentages (the offer stays on the product page and offer pages).
 */
export function offerLineForCard<T extends { badge: string; percent: number | null }>(
  offer: T | null | undefined,
  /** The server's markdown (UAE-G450); null: the card is not marked down. */
  markdown: { percentOff: number } | null,
): T | null {
  if (!offer?.badge.trim()) return null;
  if (markdown && markdown.percentOff >= 1 && offer.percent != null && offer.percent !== markdown.percentOff) return null;
  return offer;
}

function positiveNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) && number > 0 ? number : null;
}
