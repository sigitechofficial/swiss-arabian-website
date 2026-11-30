import { useOptionalMarket } from "@/providers/MarketProvider";
import { readCurrencyCode } from "@/lib/format/money";

/**
 * The selected market's currency (ISO 4217): the fallback for amounts whose data comes without
 * a currency. Null outside a market or before one is resolved: there is no default currency, and
 * an amount is never shown in another market's (AED in Kuwait).
 */
export function useMarketCurrency(): string | null {
  return readCurrencyCode(useOptionalMarket()?.catalogContext?.currencyCode);
}
