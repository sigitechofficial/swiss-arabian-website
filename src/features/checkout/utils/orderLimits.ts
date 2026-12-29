import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import type { CheckoutOrderLimits } from "../types/checkout";

const read = (value: string | null | undefined): number | null => {
  const number = value == null || value.trim() === "" ? NaN : Number(value);
  return Number.isFinite(number) ? number : null;
};

/**
 * Why this bag cannot be ordered yet: below the market's lowest order (and how much to add) or above
 * its highest. The server measured the bag (goods after discounts, without delivery) and refuses the
 * order by the same rule. Null when the bag fits, or the market takes any amount.
 */
export function orderLimitText(
  limits: CheckoutOrderLimits | null | undefined,
  currency: string | null | undefined,
  t: Translator,
): string | null {
  const amount = read(limits?.amount);
  if (!limits || amount == null || !currency) return null;
  const min = read(limits.min);
  const max = read(limits.max);
  if (min != null && amount < min) {
    return t("checkout.limits.tooSmall", {
      min: formatMoney(min, currency, { trimWholeAmounts: true }),
      missing: formatMoney(min - amount, currency, { trimWholeAmounts: true }),
    });
  }
  if (max != null && amount > max) {
    return t("checkout.limits.tooLarge", { max: formatMoney(max, currency, { trimWholeAmounts: true }) });
  }
  return null;
}
