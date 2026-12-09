"use client";

import { parseMoney } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import { useMarket } from "@/providers/MarketProvider";
import type { StorefrontMarketDelivery } from "../types/market";
import { useStorefrontMarkets } from "./useStorefrontMarkets";

/**
 * The selected market's delivery promises from `GET /storefront/markets` (standard / express,
 * cash on delivery). Marketing lines only: whether a bag's delivery is free is the bag quote's
 * `freeDelivery` block (UAE-G449), and checkout's delivery methods decide the fee.
 */
export function useMarketDelivery(): {
  delivery: StorefrontMarketDelivery | null;
  /**
   * "Free {method} over {amount}": the standard delivery method's own threshold, named, so the
   * line never promises free delivery on a method (express) that has another rule. Null when the
   * standard method has no threshold.
   */
  standardFreeOver: { threshold: number; methodName: string } | null;
  currency: string | null;
  cashOnDelivery: boolean;
} {
  const { marketId } = useMarket();
  const locale = useShopLocale();
  const { data } = useStorefrontMarkets();
  // Market codes match exactly as the backend sends them (UAE-G612).
  const zone = marketId?.trim() ?? "";
  const market = (zone ? data?.markets.find((m) => m.zoneCode === zone) : data?.defaultMarket) ?? null;
  const delivery = market?.delivery ?? null;
  const standard = delivery?.standard ?? null;
  const threshold = parseMoney(standard?.freeDeliveryThreshold);
  const methodName = standard ? nameInLanguage(standard.displayNames, locale, standard.displayName) : "";
  return {
    delivery,
    standardFreeOver: threshold != null && threshold > 0 && methodName ? { threshold, methodName } : null,
    currency: delivery?.currencyCode ?? market?.defaultCurrencyCode ?? null,
    cashOnDelivery: Boolean(delivery?.cashOnDelivery?.available),
  };
}
