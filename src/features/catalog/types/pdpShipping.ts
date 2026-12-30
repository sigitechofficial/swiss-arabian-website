import type { DeliveryFeeRange } from "@/lib/format/deliveryFee";
import type { ClosedDays } from "@/lib/format/closedDays";
import type { MarketCutoff } from "@/lib/format/marketClock";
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
  /** The method's days, plus the wait for closed days when an order placed now has to wait. */
  estimatedMinDays: number | null;
  estimatedMaxDays: number | null;
  currencyCode: string;
  baseDeliveryFee: string | null;
  /** Set when the market prices delivery by weight: the fee is within it. Older backends omit it. */
  feeByWeight?: DeliveryFeeRange | null;
  freeDeliveryThreshold: string | null;
  /** Orders before this time on the market clock leave the same day; null = none (UAE-G105). */
  orderCutoff: StorefrontOrderCutoff | null;
  /** The day an order placed now leaves ("2027-01-03"), when it has to wait for closed days (ST-16). */
  leavesOn: string | null;
};

/** A same-day dispatch cut-off on the market clock (UAE-G105). */
export type StorefrontOrderCutoff = MarketCutoff & {
  /** The market's closed days: nothing leaves on one, whatever the time. */
  closed?: ClosedDays;
};
