import type { StorefrontMarketDelivery } from "@/features/markets/types/market";
import type { MarketPolicies } from "@/features/site-pages/api/sitePages.service";

/** What the Shipping tab says beyond the product's own `shippingPromise`. */
export type MarketShippingFacts = Pick<StorefrontMarketDelivery, "cashOnDelivery" | "currencyCode"> & {
  /** The market's published policy pages. */
  policies: MarketPolicies;
};

/** `data.shippingPromise` on PDP only — listing cards do not include this. */
export type StorefrontShippingPromise = {
  zoneDeliveryMethodId: string;
  partnerCode: string;
  methodCode: string;
  displayName: string;
  isDefault: boolean;
  estimatedMinDays: number | null;
  estimatedMaxDays: number | null;
  currencyCode: string;
  baseDeliveryFee: string | null;
  freeDeliveryThreshold: string | null;
  /** Orders before this time on the market clock leave the same day; null = none (UAE-G105). */
  orderCutoff: StorefrontOrderCutoff | null;
};

/** A same-day dispatch cut-off on the market clock (UAE-G105). */
export type StorefrontOrderCutoff = {
  /** "14:00", 24-hour. */
  time: string;
  /** ISO weekdays (1 = Monday) it holds; empty = every day. */
  weekdays: number[];
  /** The market clock (IANA). */
  timeZone: string;
};
