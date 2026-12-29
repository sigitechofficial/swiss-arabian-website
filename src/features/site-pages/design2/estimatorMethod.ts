import { parseClosedDays, waitsAroundCutoff } from "@/lib/format/closedDays";
import { highestDeliveryFee, type DeliveryFeeRange } from "@/lib/format/deliveryFee";
import type { StorefrontMarketDeliveryMethod } from "@/features/markets/types/market";

export type D2EstimatorMethod = {
  code: string;
  name: string;
  minDays: number | null;
  maxDays: number | null;
  /** The fee; the highest one when the market prices delivery by weight (`feeByWeight`). */
  fee: number | null;
  feeByWeight?: DeliveryFeeRange | null;
  freeFrom: number | null;
  /** "15:00" on the market clock; null: no same-day promise. */
  cutoff: string | null;
  /** Days an order placed today waits for closed days, before and after the cut-off (ST-16). */
  wait?: { before: number; after: number };
};

/** A market delivery method (admin Market → Shipping) as the estimator reads it. */
export function estimatorMethod(
  method: StorefrontMarketDeliveryMethod | null | undefined,
  locale: string,
  /** `delivery.closedDays` of the market. */
  closedDays: unknown = null,
): D2EstimatorMethod | null {
  if (!method) return null;
  const amount = (value: string | null) => {
    if (value == null || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };
  const base = locale.split("-")[0];
  return {
    code: method.methodCode,
    name:
      method.displayNames?.[locale] ??
      method.displayNames?.[base] ??
      method.displayNames?.en ??
      method.displayName ??
      method.methodCode,
    minDays: method.estimatedMinDays,
    maxDays: method.estimatedMaxDays,
    fee: highestDeliveryFee(method),
    feeByWeight: method.feeByWeight ?? null,
    freeFrom: amount(method.freeDeliveryThreshold),
    cutoff: method.orderCutoff?.time ?? null,
    wait: waitsAroundCutoff(parseClosedDays(closedDays), new Date()),
  };
}
