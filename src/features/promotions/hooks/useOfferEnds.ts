"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { offerEndDay } from "../types/discovery";
import { usePromotionDiscovery } from "./usePromotionDiscovery";

/**
 * "Ends 7 December" for an applied offer, by its campaign code, from the market's live offers
 * and in the market's clock (UAE-G103). Null for an offer with no end date or not listed.
 */
export function useOfferEnds(): (code: string | null) => string | null {
  const t = useShopCopy();
  const locale = useShopLocale();
  const marketZone = useMarketTimeZone();
  const discovery = usePromotionDiscovery([]).data;
  return (code) => {
    if (!code || !discovery) return null;
    const offer = discovery.offers.find((item) => item.campaignCode === code);
    const day = offer ? offerEndDay(offer.endsAt, discovery.timeZone ?? marketZone, locale) : null;
    return day ? t("promo.endsOn", { date: day }) : null;
  };
}
