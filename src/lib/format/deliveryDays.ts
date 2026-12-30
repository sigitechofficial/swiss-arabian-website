import { intlLocale } from "@/lib/i18n/locales";
import type { Translator } from "@/lib/i18n/messages";

/**
 * Delivery days on the website: the one place that writes a delivery method's estimate (B13-4).
 * The days come only from the method (Markets → shipping: estimatedMinDays / estimatedMaxDays);
 * nothing hand-types a number. Every place that states them (product page, checkout, Sapil's
 * perks, the `{deliveryDays}` content token) formats them here, so they always read the same.
 *
 * Numbers read in the page's number format with Latin digits, like prices and counts
 * (`messages.ts` formatCount); the range is the language's own ("2–5", "2 à 5"): `format.dayRange`.
 */
export type DeliveryDaysEstimate = { min: number | null | undefined; max: number | null | undefined };

function whole(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : null;
}

/** A day count in the page's number format (Latin digits, as prices and counts). */
export function formatDayCount(days: number, locale: string): string {
  try {
    return new Intl.NumberFormat(intlLocale(locale), { numberingSystem: "latn" }).format(days);
  } catch {
    return String(days);
  }
}

/**
 * The estimate's two ends, formatted; null when the method has no estimate. One end alone, or
 * the same number twice, is a single day count.
 */
export function deliveryDaysParts(
  estimate: DeliveryDaysEstimate,
  locale: string,
): { min: string; max: string; single: boolean } | null {
  const low = whole(estimate.min);
  const high = whole(estimate.max);
  if (low == null && high == null) return null;
  const from = low ?? (high as number);
  const to = high ?? from;
  const [a, b] = from <= to ? [from, to] : [to, from];
  return { min: formatDayCount(a, locale), max: formatDayCount(b, locale), single: a === b };
}

/** "5–10 working days", "1 working day"; null when there is no number. */
export function workingDaysText(estimate: DeliveryDaysEstimate, locale: string, t: Translator): string | null {
  const range = deliveryDaysText(estimate, locale, t);
  if (!range) return null;
  return t("format.workingDays", { range, count: Math.max(estimate.min ?? 0, estimate.max ?? 0) });
}

/** "30 minutes", "24 hours": whole hours are said in hours; null for none. */
export function minutesText(minutes: number | null | undefined, t: Translator): string | null {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) return null;
  return minutes % 60 === 0 ? t("format.hours", { count: minutes / 60 }) : t("format.minutes", { count: minutes });
}

/** "2–5", "3": the estimate as the page writes it; null when the method has none. */
export function deliveryDaysText(estimate: DeliveryDaysEstimate, locale: string, t: Translator): string | null {
  const parts = deliveryDaysParts(estimate, locale);
  if (!parts) return null;
  return parts.single ? parts.min : t("format.dayRange", { min: parts.min, max: parts.max });
}
