import type {
  ReviewSort,
  StorefrontPdpReviews,
  StorefrontPublicReview,
  StorefrontReviewDisplay,
  StorefrontReviewPage,
  StorefrontReviewSummary,
  StorefrontShopReview,
  StorefrontShopReviews,
} from "../types/pdpReviews";
import { formatMarketDate } from "@/lib/format/marketDate";

function asText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value.trim());
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

const SORTS: ReviewSort[] = ["useful", "newest", "rating_high", "rating_low"];

export const DEFAULT_REVIEW_DISPLAY: StorefrontReviewDisplay = {
  showVerifiedBadge: true,
  showReplies: true,
  minReviewsToShowStars: 1,
};

function parseBreakdown(raw: unknown): StorefrontReviewSummary["ratingBreakdown"] {
  const row = asRecord(raw);
  return {
    "1": Math.max(0, Math.trunc(asNumber(row["1"]))),
    "2": Math.max(0, Math.trunc(asNumber(row["2"]))),
    "3": Math.max(0, Math.trunc(asNumber(row["3"]))),
    "4": Math.max(0, Math.trunc(asNumber(row["4"]))),
    "5": Math.max(0, Math.trunc(asNumber(row["5"]))),
  };
}

function parseTranslation(raw: unknown): StorefrontPublicReview["translation"] {
  const row = asRecord(raw);
  const language = asText(row.language);
  const title = asText(row.title);
  const body = asText(row.body);
  return language && (title || body) ? { language, title, body } : null;
}

export function parseReviewItem(raw: unknown): StorefrontPublicReview | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const reviewId = asText(row.reviewId);
  const rating = Math.trunc(asNumber(row.rating));
  if (!reviewId || rating < 1 || rating > 5) return null;
  const v = asRecord(row.variant);
  const variantId = asText(v.variantId);
  const reply = asRecord(row.reply);
  const replyText = asText(reply.text);
  return {
    reviewId,
    rating,
    title: asText(row.title),
    body: asText(row.body),
    language: asText(row.language),
    translation: parseTranslation(row.translation),
    displayName: asText(row.displayName),
    verifiedPurchase: row.verifiedPurchase === true,
    createdAt: asText(row.createdAt) ?? "",
    helpfulCount: Math.max(0, Math.trunc(asNumber(row.helpfulCount))),
    reply: replyText ? { text: replyText, repliedAt: asText(reply.repliedAt) } : null,
    photos: Array.isArray(row.photos)
      ? row.photos
          .map((p) => asRecord(p))
          .filter((p) => asText(p.url))
          .map((p) => ({ id: asText(p.id) ?? asText(p.url)!, url: asText(p.url)!, alt: asText(p.alt) }))
      : [],
    variant: variantId
      ? { variantId, variantName: asText(v.variantName), sku: asText(v.sku) }
      : null,
  };
}

function parseItems(raw: unknown): StorefrontPublicReview[] {
  return Array.isArray(raw)
    ? raw.map(parseReviewItem).filter((item): item is StorefrontPublicReview => Boolean(item))
    : [];
}

export function parseReviewPage(raw: unknown): StorefrontReviewPage {
  const row = asRecord(raw);
  const items = parseItems(row.items);
  return {
    items,
    total: Math.max(0, Math.trunc(asNumber(row.total, items.length))),
    limit: Math.max(0, Math.trunc(asNumber(row.limit, items.length))),
    offset: Math.max(0, Math.trunc(asNumber(row.offset))),
  };
}

function parseSort(raw: unknown): ReviewSort {
  return SORTS.find((sort) => sort === raw) ?? "useful";
}

function parseSummary(row: Record<string, unknown>): StorefrontShopReviews["summary"] {
  return {
    averageRating: asNumber(row.averageRating),
    reviewCount: Math.max(0, Math.trunc(asNumber(row.reviewCount))),
    ratingBreakdown: parseBreakdown(row.ratingBreakdown),
    verifiedPurchaseCount: Math.max(0, Math.trunc(asNumber(row.verifiedPurchaseCount))),
  };
}

function parseDisplay(raw: unknown): StorefrontReviewDisplay {
  const display = asRecord(raw);
  return {
    showVerifiedBadge: display.showVerifiedBadge !== false,
    showReplies: display.showReplies !== false,
    minReviewsToShowStars: Math.max(1, Math.trunc(asNumber(display.minReviewsToShowStars, 1))),
  };
}

/** A page of the all-reviews list: each review with its product. */
export function parseShopReviewPage(raw: unknown): { items: StorefrontShopReview[]; total: number } {
  const row = asRecord(raw);
  const items = (Array.isArray(row.items) ? row.items : []).flatMap((entry) => {
    const review = parseReviewItem(entry);
    if (!review) return [];
    const product = asRecord(asRecord(entry).product);
    return [
      {
        ...review,
        product: { name: asText(product.name), slug: asText(product.slug), image: asText(product.image) },
      },
    ];
  });
  return { items, total: Math.max(0, Math.trunc(asNumber(row.total, items.length))) };
}

export function parseShopReviewSummary(raw: unknown): Pick<StorefrontShopReviews, "summary" | "display" | "sort"> {
  const row = asRecord(raw);
  return { summary: parseSummary(row), display: parseDisplay(row.display), sort: parseSort(row.sort) };
}

export function parsePdpReviews(raw: unknown): StorefrontPdpReviews | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const summaryRow = asRecord(row.summary);
  const productId = asText(summaryRow.productId);
  if (!productId) return null;
  const page = parseReviewPage(row);
  return {
    summary: {
      productId,
      ...parseSummary(summaryRow),
    },
    ...page,
    sort: parseSort(row.sort),
    starsVisible: row.starsVisible === true,
    display: parseDisplay(row.display),
  };
}

export function reviewStarsLabel(rating: number): string {
  const filled = Math.min(5, Math.max(0, Math.round(rating)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

/** "12 Oct 2026" in the page's language and the market's time zone (same on server and browser). */
export function reviewDate(iso: string, locale: string, timeZone: string): string {
  return formatMarketDate(iso, locale, timeZone, { day: "numeric", month: "short", year: "numeric" });
}
