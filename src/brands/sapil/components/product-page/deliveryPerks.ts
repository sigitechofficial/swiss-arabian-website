import type { StorefrontShippingPromise } from "@/features/catalog/types/pdpShipping";
import { closedDaysWait } from "@/lib/format/closedDays";
import type { MarketDelivery } from "@/features/markets/utils/marketMerchSettings";
import { NOT_RETURNABLE, type ReturnPromise } from "@/features/afterSales/utils/returnPromise";

export type DeliveryPerk =
  | { kind: "free"; threshold: number }
  | { kind: "days"; min: number; max: number }
  | { kind: "cod" }
  /** The market's return promise (`returnPromise`, D133): the same rule on both brands. */
  | { kind: "returns"; days: number; free: boolean }
  /** The market takes no returns of this product. */
  | { kind: "noReturns" };

function amount(value: string | null | undefined): number | null {
  const n = value == null ? NaN : Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * The product page's delivery notes, from data only: the product's delivery
 * promise (this market's default method), else the market's delivery settings;
 * "pay on delivery" only when the market offers cash on delivery.
 */
export function deliveryPerks(
  promise: StorefrontShippingPromise | null | undefined,
  market: MarketDelivery | null | undefined,
  returns: ReturnPromise | null = null,
  /** False: this product has no cash on delivery, whatever the market offers. */
  codAllowed = true,
): DeliveryPerk[] {
  const perks: DeliveryPerk[] = [];
  // The standard method's own threshold (D87), as the bag and checkout apply it.
  const threshold = amount(promise?.freeDeliveryThreshold) ?? amount(market?.standard?.freeDeliveryThreshold);
  if (threshold != null) perks.push({ kind: "free", threshold });
  // The promise already counts closed days (`parseShippingPromise`); the market's own days do not.
  const own = promise?.estimatedMinDays ?? promise?.estimatedMaxDays;
  const usual = own == null ? market?.standard : null;
  const wait = usual ? closedDaysWait(market?.closedDays, new Date(), usual.orderCutoff).extraDays : 0;
  const plus = (days: number | null | undefined) => (days == null ? null : days + wait);
  const min = usual ? plus(usual.estimatedMinDays) : (promise?.estimatedMinDays ?? null);
  const max = usual ? plus(usual.estimatedMaxDays) : (promise?.estimatedMaxDays ?? null);
  if (min != null || max != null) perks.push({ kind: "days", min: min ?? (max as number), max: max ?? (min as number) });
  if (codAllowed && market?.cashOnDelivery.available) perks.push({ kind: "cod" });
  if (returns === NOT_RETURNABLE) perks.push({ kind: "noReturns" });
  else if (returns) perks.push({ kind: "returns", days: returns.days, free: returns.free });
  return perks;
}
