"use client";

import { useMemo } from "react";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { useStorefrontMarkets } from "@/features/markets/hooks/useStorefrontMarkets";
import { useMarket } from "@/providers/MarketProvider";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ContentTokenValues } from "../utils/contentTokens";
import { contentTokenValues } from "../utils/contentTokenValues";

/** The selected market's content token values in the page's language (`contentTokens.ts`). */
export function useContentTokenValues(): ContentTokenValues {
  const locale = useShopLocale();
  const t = useShopCopy();
  const { delivery } = useMarketDelivery();
  // The same market `useMarketDelivery` reads: its return windows (UAE-G1233).
  const { marketId } = useMarket();
  const { data } = useStorefrontMarkets();
  const zone = marketId?.trim() ?? "";
  const market = (zone ? data?.markets.find((m) => m.zoneCode === zone) : data?.defaultMarket) ?? null;
  const returnWindows = market?.returnWindows ?? null;
  return useMemo(
    () => contentTokenValues(delivery, locale, t, returnWindows),
    [delivery, locale, t, returnWindows],
  );
}
