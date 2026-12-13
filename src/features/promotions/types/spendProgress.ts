import { parseMoney, readCurrencyCode } from "@/lib/format/money";

/**
 * How far the shopper's bag plus the product on the page is from an offer's spend goal, decided by
 * the server with checkout's own rules (`GET /storefront/promotions/spend-progress`, UAE-G448).
 * The website draws the bar; it never reads a goal from the offer's wording.
 */
export type OfferSpendState = "UNLOCKED" | "IN_PROGRESS" | "SPEND_MET";

export type OfferSpendProgress = {
  campaignCode: string;
  state: OfferSpendState;
  currencyCode: string;
  threshold: number;
  spent: number;
  remaining: number;
  /** Whether the product on the page counts toward the goal. */
  productCounts: boolean;
  /**
   * The bag on its own (`state` is the bag plus the product on the page). Absent from older
   * servers: then `state` is all there is.
   */
  bagState?: OfferSpendState;
  /**
   * What the bag on its own counts toward the same goal (capped at it). Absent from older servers:
   * then the bar shows `spent` (the bag plus the product) alone.
   */
  bagSpent?: number;
};

const STATES: readonly OfferSpendState[] = ["UNLOCKED", "IN_PROGRESS", "SPEND_MET"];

function row(value: unknown): OfferSpendProgress | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const campaignCode = typeof item.campaignCode === "string" ? item.campaignCode.trim() : "";
  const state = STATES.find((known) => known === item.state);
  const currencyCode = readCurrencyCode(item.currencyCode);
  const threshold = parseMoney(item.threshold);
  const spent = parseMoney(item.spent);
  const remaining = parseMoney(item.remaining);
  if (!campaignCode || !state || !currencyCode || threshold == null || threshold <= 0) return null;
  if (spent == null || remaining == null) return null;
  return {
    campaignCode,
    state,
    currencyCode,
    threshold,
    spent,
    remaining,
    productCounts: item.productCounts === true,
    ...(STATES.find((known) => known === item.bagState) ? { bagState: item.bagState as OfferSpendState } : {}),
    ...(parseMoney(item.bagSpent) != null ? { bagSpent: parseMoney(item.bagSpent)! } : {}),
  };
}

/** The server's rows; a row it cannot read is left out (no bar), never guessed. */
export function readOfferSpendProgress(value: unknown): OfferSpendProgress[] {
  const offers =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as { offers?: unknown }).offers
      : null;
  if (!Array.isArray(offers)) return [];
  return offers.map(row).filter((item): item is OfferSpendProgress => item !== null);
}
