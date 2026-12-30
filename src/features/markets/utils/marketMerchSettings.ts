import { parseFeeRange, type DeliveryFeeRange } from "@/lib/format/deliveryFee";
import { parseClosedDays, type ClosedDays } from "@/lib/format/closedDays";
import type { MarketCutoff } from "@/lib/format/marketClock";
import { parseOrderCutoff } from "@/features/catalog/utils/orderCutoff";

/**
 * Market-wide merchandising settings from `GET /storefront/markets` (per market):
 * the "Under <currency> X" price-edit tiers and the delivery / cash-on-delivery
 * promises. Read defensively: older APIs send neither field.
 */

export type MarketDeliveryPromise = {
  methodCode: string;
  methodType: string;
  displayName: string;
  fee: string | null;
  feeByWeight?: DeliveryFeeRange | null;
  freeDeliveryThreshold: string | null;
  estimatedMinDays: number | null;
  estimatedMaxDays: number | null;
  /** The last time to order for the same day; null when there is none. */
  orderCutoff?: MarketCutoff | null;
};

export type MarketDelivery = {
  currencyCode: string | null;
  /**
   * Lowest free-delivery threshold of the market's methods; null = none. Not a shopper promise: the
   * shop shows the standard method's own threshold (`standard.freeDeliveryThreshold`, D87).
   */
  freeDeliveryThreshold: string | null;
  standard: MarketDeliveryPromise | null;
  express: MarketDeliveryPromise | null;
  /** Days on which no order leaves (ST-16); null: none. */
  closedDays?: ClosedDays | null;
  cashOnDelivery: {
    available: boolean;
    minOrderAmount: string | null;
    maxOrderAmount: string | null;
    fee: string | null;
  };
};

export type MarketMerchSettings = {
  priceEditTiers: number[];
  /**
   * Most units of one item a bag line can hold in this market (admin Market → defaults,
   * UAE-G461); the cart refuses more. Null: the market has no per-line limit.
   */
  maxQuantityPerLine: number | null;
  delivery: MarketDelivery | null;
};

function text(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function int(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? Math.trunc(n) : null;
}

/**
 * Ascending, unique, positive prices, as the market sends them (the backend applies its own
 * default, UAE-G462). None sent: no "Under X" pages.
 */
export function readPriceEditTiers(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const tiers = [
    ...new Set(
      raw
        .map((v) => (typeof v === "string" ? Number(v) : v))
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0),
    ),
  ].sort((a, b) => a - b);
  return tiers;
}

/** The market's per-line limit: a whole number of at least 1, else none. */
export function readMaxQuantityPerLine(raw: unknown): number | null {
  return typeof raw === "number" && Number.isInteger(raw) && raw >= 1 ? raw : null;
}

function readPromise(raw: unknown): MarketDeliveryPromise | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const methodCode = text(row.methodCode);
  if (!methodCode) return null;
  return {
    methodCode,
    methodType: text(row.methodType) ?? "",
    displayName: text(row.displayName) ?? methodCode,
    fee: text(row.fee),
    feeByWeight: parseFeeRange(row.feeByWeight),
    freeDeliveryThreshold: text(row.freeDeliveryThreshold),
    estimatedMinDays: int(row.estimatedMinDays),
    estimatedMaxDays: int(row.estimatedMaxDays),
    orderCutoff: parseOrderCutoff(row.orderCutoff),
  };
}

export function readMarketDelivery(raw: unknown): MarketDelivery | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const cod = (row.cashOnDelivery && typeof row.cashOnDelivery === "object"
    ? row.cashOnDelivery
    : {}) as Record<string, unknown>;
  return {
    currencyCode: text(row.currencyCode),
    freeDeliveryThreshold: text(row.freeDeliveryThreshold),
    standard: readPromise(row.standard),
    express: readPromise(row.express),
    closedDays: parseClosedDays(row.closedDays),
    cashOnDelivery: {
      available: cod.available === true,
      minOrderAmount: text(cod.minOrderAmount),
      maxOrderAmount: text(cod.maxOrderAmount),
      fee: text(cod.fee),
    },
  };
}

/** Settings of one market row (`StorefrontMarket` plus the newer fields). */
export function readMarketMerchSettings(market: unknown): MarketMerchSettings {
  const row = (market && typeof market === "object" ? market : {}) as Record<string, unknown>;
  return {
    priceEditTiers: readPriceEditTiers(row.priceEditTiers),
    maxQuantityPerLine: readMaxQuantityPerLine(row.maxQuantityPerLine),
    delivery: readMarketDelivery(row.delivery),
  };
}
