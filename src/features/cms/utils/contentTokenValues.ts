import { deliveryDaysText } from "@/lib/format/deliveryDays";
import { formatMoney, parseMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import type { StorefrontMarketDelivery } from "@/features/markets/types/market";
import type { ContentTokenValues } from "./contentTokens";

/**
 * The market's values for the content tokens (`contentTokens.ts`), from its standard delivery
 * method (Markets → shipping), in the page's language. A value the market lacks is null.
 */
export function contentTokenValues(
  delivery: StorefrontMarketDelivery | null | undefined,
  locale: string,
  t: Translator,
): ContentTokenValues {
  const standard = delivery?.standard ?? null;
  const threshold = parseMoney(standard?.freeDeliveryThreshold);
  const currency = delivery?.currencyCode ?? null;
  return {
    freeDeliveryThreshold:
      threshold != null && threshold > 0 && currency
        ? formatMoney(threshold, currency, { locale, trimWholeAmounts: true })
        : null,
    deliveryDays: standard
      ? deliveryDaysText({ min: standard.estimatedMinDays, max: standard.estimatedMaxDays }, locale, t)
      : null,
  };
}
