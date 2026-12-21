"use client";

import { useEffect } from "react";
import type { OfferUnavailable } from "../api/catalog.service";
import { offerEndDay } from "@/features/promotions/types/discovery";
import { usePromotionDiscovery } from "@/features/promotions/hooks/usePromotionDiscovery";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * What an offer's product list says when it cannot list (O5), for both brands' views (owner,
 * Azure dev 2026-12-18: the page said only "This offer has ended." for every refusal, also for a
 * live offer). The reason in a sentence with the offer's name and end date, a lead, the offers
 * running now (the market's tiles), and for an offer shopped elsewhere (a bundle's build page, its
 * collection) the move there.
 */
export function useOfferUnavailable(unavailable: OfferUnavailable | null) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const router = useLocaleRouter();
  const discovery = usePromotionDiscovery();
  const elsewhere = unavailable?.reason === "ELSEWHERE" ? unavailable.path : null;

  useEffect(() => {
    if (elsewhere) router.replace(elsewhere);
  }, [elsewhere, router]);

  const offer = unavailable?.publicTitle ?? t("catalog.offer.thisOffer");
  const timeZone = discovery.data?.timeZone ?? null;
  const date =
    unavailable?.endsAt && timeZone ? offerEndDay(unavailable.endsAt, timeZone, locale) : null;
  const heading = !unavailable
    ? t("catalog.offer.notFound")
    : elsewhere
      ? t("catalog.offer.moving")
      : unavailable.reason === "ENDED"
        ? date
          ? t("catalog.offer.endedOn", { offer, date })
          : t("catalog.offer.endedNoDate", { offer })
        : unavailable.reason === "NOT_IN_MARKET"
          ? t("catalog.offer.notInMarket", { offer })
          : t("catalog.offer.notFound");
  const running = (discovery.data?.tiles ?? []).filter(
    (tile) => tile.destination.path && tile.campaignCode !== unavailable?.publicTitle,
  );
  return {
    heading,
    lead: t("catalog.offer.lead"),
    runningTitle: t("catalog.offer.runningNow"),
    /** The offers running now in this market (up to three), as the listing's tiles. */
    running: running.slice(0, 3),
    redirecting: Boolean(elsewhere),
  };
}
