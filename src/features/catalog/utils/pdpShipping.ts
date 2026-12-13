import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import type { ReturnPromise } from "@/features/afterSales/utils/returnPromise";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import type { StorefrontShippingPromise } from "../types/pdpShipping";
import { parseOrderCutoff } from "./orderCutoff";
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
  return {
    zoneDeliveryMethodId,
    partnerCode,
    methodCode,
    displayName,
    isDefault: row.isDefault === true,
    estimatedMinDays: asInt(row.estimatedMinDays),
    estimatedMaxDays: asInt(row.estimatedMaxDays),
    currencyCode,
    baseDeliveryFee: asText(row.baseDeliveryFee),
    freeDeliveryThreshold: asText(row.freeDeliveryThreshold),
    orderCutoff: parseOrderCutoff(row.orderCutoff),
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
 * a fixed number. Null when the market takes no returns or the policy is not known.
 */
export function returnPromiseLine(promise: ReturnPromise | null, t: Translator = pageTranslator()): string | null {
  if (!promise) return null;
  return t(promise.free ? "pdp.returns.free" : "pdp.returns.window", { days: promise.days });
}

export function shippingTabCopy(
  promise: StorefrontShippingPromise | null,
  t: Translator = pageTranslator(),
  locale: string = DEFAULT_LOCALE,
  returns: ReturnPromise | null = null,
): string | null {
  if (!promise) return null;
  const days = shippingDaysLine(promise, t, locale);
  const free = shippingThresholdLine(promise, t);
  const parts = [days, free, returnPromiseLine(returns, t)].filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}
