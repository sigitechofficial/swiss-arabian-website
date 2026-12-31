import { closedDaysWait } from "@/lib/format/closedDays";
import { deliveryDaysText, formatDayCount, minutesText } from "@/lib/format/deliveryDays";
import { deliveryFeeText } from "@/lib/format/deliveryFee";
import { formatMoney, parseMoney } from "@/lib/format/money";
import { clockTime } from "@/lib/format/clockTime";
import type { Translator } from "@/lib/i18n/messages";
import type { StorefrontMarketDelivery, StorefrontMarketReturnWindows } from "@/features/markets/types/market";
import type { ContentTokenValues } from "./contentTokens";

/**
 * The market's values for the content tokens (`contentTokens.ts`), from its standard delivery
 * method (Markets → shipping) and its after-sales policy (`returnWindows`, UAE-G1233), in the
 * page's language. A value the market lacks is null.
 */
export function contentTokenValues(
  delivery: StorefrontMarketDelivery | null | undefined,
  locale: string,
  t: Translator,
  returnWindows?: StorefrontMarketReturnWindows | null,
  now: Date = new Date(),
): ContentTokenValues {
  const days = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value) && value > 0 ? formatDayCount(value, locale) : null;
  const standard = delivery?.standard ?? null;
  const threshold = parseMoney(standard?.freeDeliveryThreshold);
  const currency = delivery?.currencyCode ?? null;
  // Counted from today, like the product page: days on which no order leaves are in them.
  const { extraDays } = closedDaysWait(delivery?.closedDays, now, standard?.orderCutoff);
  const plus = (value: number | null | undefined) => (value == null ? null : value + extraDays);
  return {
    freeDeliveryThreshold:
      threshold != null && threshold > 0 && currency
        ? formatMoney(threshold, currency, { locale, trimWholeAmounts: true })
        : null,
    deliveryFee:
      standard && currency ? deliveryFeeText(standard, currency, t, { locale, trimWholeAmounts: true }) : null,
    deliveryDays: standard
      ? deliveryDaysText({ min: plus(standard.estimatedMinDays), max: plus(standard.estimatedMaxDays) }, locale, t)
      : null,
    orderCutoff: standard?.orderCutoff?.time ? clockTime(standard.orderCutoff.time, locale) : null,
    returnWindowDays: days(returnWindows?.returnWindowDays),
    exchangeWindowDays: days(returnWindows?.exchangeWindowDays),
    refundDays: returnWindows?.refundDays ? deliveryDaysText(returnWindows.refundDays, locale, t) : null,
    cancelWindow: minutesText(returnWindows?.cancelWindowMinutes, t),
  };
}
