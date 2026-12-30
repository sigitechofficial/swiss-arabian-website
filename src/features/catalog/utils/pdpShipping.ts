import { deliveryFeeText, highestDeliveryFee, parseFeeRange } from "@/lib/format/deliveryFee";
import { formatMoney, parseMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { NOT_RETURNABLE, type ReturnPromise } from "@/features/afterSales/utils/returnPromise";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { MarketShippingFacts, StorefrontShippingPromise } from "../types/pdpShipping";
import { parseOrderCutoff } from "./orderCutoff";
import { closedDaysWait, parseClosedDays } from "@/lib/format/closedDays";
import { deliveryDaysText } from "@/lib/format/deliveryDays";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

function asInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === "string" && value.trim()) {
    const n = Number(value.trim());
    return Number.isFinite(n) ? Math.trunc(n) : null;
  }
  return null;
}

function asText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export function parseShippingPromise(raw: unknown): StorefrontShippingPromise | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const zoneDeliveryMethodId = asText(row.zoneDeliveryMethodId);
  const partnerCode = asText(row.partnerCode);
  const methodCode = asText(row.methodCode);
  const displayName = asText(row.displayName);
  const currencyCode = asText(row.currencyCode);
  if (!zoneDeliveryMethodId || !partnerCode || !methodCode || !displayName || !currencyCode) {
    return null;
  }
  const closed = parseClosedDays(row.closedDays);
  const orderCutoff = parseOrderCutoff(row.orderCutoff, closed);
  const { extraDays, leavesOn } = closedDaysWait(closed, new Date(), orderCutoff);
  const days = (value: unknown) => {
    const own = asInt(value);
    return own == null ? null : own + extraDays;
  };
  return {
    zoneDeliveryMethodId,
    partnerCode,
    methodCode,
    displayName,
    isDefault: row.isDefault === true,
    estimatedMinDays: days(row.estimatedMinDays),
    estimatedMaxDays: days(row.estimatedMaxDays),
    currencyCode,
    baseDeliveryFee: asText(row.baseDeliveryFee),
    feeByWeight: parseFeeRange(row.feeByWeight),
    freeDeliveryThreshold: asText(row.freeDeliveryThreshold),
    orderCutoff,
    leavesOn,
  };
}

/** "Order today — delivered in 2–5 working days.": the method's own estimate (`lib/format/deliveryDays`). */
export function shippingDaysLine(
  promise: StorefrontShippingPromise,
  t: Translator = pageTranslator(),
  locale: string = DEFAULT_LOCALE,
): string | null {
  const days = deliveryDaysText({ min: promise.estimatedMinDays, max: promise.estimatedMaxDays }, locale, t);
  return days ? t("pdp.shipping.days", { days }) : null;
}

export function shippingThresholdLine(
  promise: StorefrontShippingPromise,
  t: Translator = pageTranslator(),
): string | null {
  const raw = promise.freeDeliveryThreshold;
  if (!raw) return null;
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  // The amount itself counts (checkout's "and over"), shown whole ("250", not "250.00"; Azure QA-68).
  return t("pdp.shipping.freeOver", { amount: formatMoney(amount, promise.currencyCode, { trimWholeAmounts: true }) });
}

/**
 * "Free returns within 14 days." from the market's after-sales policy (`returnPromise`, D128): never
 * a fixed number; "This item can't be returned." for a product the policy leaves out. Null when
 * the market takes no returns or the policy is not known.
 */
export function returnPromiseLine(promise: ReturnPromise | null, t: Translator = pageTranslator()): string | null {
  if (!promise) return null;
  if (promise === NOT_RETURNABLE) return t("pdp.returns.notReturnable");
  return t(promise.free ? "pdp.returns.free" : "pdp.returns.window", { days: promise.days });
}

/** An amount above zero, whole amounts without decimals ("250"); null for none, zero or unreadable. */
function positiveMoney(raw: string | null | undefined, currency: string): string | null {
  const amount = parseMoney(raw);
  return amount != null && amount > 0 ? formatMoney(amount, currency, { trimWholeAmounts: true }) : null;
}

export type ShippingRow = { key: "fee" | "cod" | "codFee"; label: string; value: string };

/**
 * The Shipping tab's facts (owner, 2026-12-27): the delivery fee and cash on delivery. The days, the
 * free delivery amount and the returns are the lines under the Add button and are not said again.
 * The fee comes from the same `shippingPromise` as those lines, so the two never disagree. What the
 * market has not set is left out.
 */
export function shippingRows(
  promise: StorefrontShippingPromise | null,
  market: Pick<MarketShippingFacts, "cashOnDelivery" | "currencyCode">,
  t: Translator = pageTranslator(),
  /** False: the market has COD, this product does not (`codAllowed`). */
  codAllowed = true,
): ShippingRow[] {
  const rows: ShippingRow[] = [];

  const delivery = promise && { fee: promise.baseDeliveryFee, feeByWeight: promise.feeByWeight };
  const fee = delivery && highestDeliveryFee(delivery);
  if (promise && delivery && fee != null && fee >= 0) {
    const amount = positiveMoney(promise.freeDeliveryThreshold, promise.currencyCode);
    const money = deliveryFeeText(delivery, promise.currencyCode, t);
    const value = !money ? t("orders.free") : amount ? t("pdp.shipping.feeBelow", { fee: money, amount }) : money;
    rows.push({ key: "fee", label: t("returnEstimate.delivery"), value });
  }

  const cod = market.cashOnDelivery;
  if (cod?.available && !codAllowed) {
    rows.push({ key: "cod", label: t("payments.cod"), value: t("pdp.shipping.codNotForProduct") });
  } else if (cod?.available) {
    const currency = market.currencyCode ?? promise?.currencyCode ?? "";
    const min = positiveMoney(cod.minOrderAmount, currency);
    const max = positiveMoney(cod.maxOrderAmount, currency);
    const value =
      min && max
        ? t("pdp.shipping.codBetween", { min, max })
        : min
          ? t("pdp.shipping.codFrom", { min })
          : max
            ? t("pdp.shipping.codUpTo", { max })
            : t("pdp.shipping.codAvailable");
    rows.push({ key: "cod", label: t("payments.cod"), value });
    const codFee = positiveMoney(cod.fee, currency);
    if (codFee) rows.push({ key: "codFee", label: t("pdp.shipping.codFee"), value: codFee });
  }
  return rows;
}
