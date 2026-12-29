import { deliveryDaysText, formatDayCount } from "@/lib/format/deliveryDays";
import { deliveryFeeText } from "@/lib/format/deliveryFee";
import { formatMoney, parseMoney } from "@/lib/format/money";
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
): ContentTokenValues {
  const days = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value) && value > 0 ? formatDayCount(value, locale) : null;
  const standard = delivery?.standard ?? null;
  const threshold = parseMoney(standard?.freeDeliveryThreshold);
  const currency = delivery?.currencyCode ?? null;
  return {
    freeDeliveryThreshold:
      threshold != null && threshold > 0 && currency
        ? formatMoney(threshold, currency, { locale, trimWholeAmounts: true })
        : null,
    deliveryFee:
      standard && currency ? deliveryFeeText(standard, currency, t, { locale, trimWholeAmounts: true }) : null,
    deliveryDays: standard
      ? deliveryDaysText({ min: standard.estimatedMinDays, max: standard.estimatedMaxDays }, locale, t)
      : null,
    returnWindowDays: days(returnWindows?.returnWindowDays),
    exchangeWindowDays: days(returnWindows?.exchangeWindowDays),
  };
}
