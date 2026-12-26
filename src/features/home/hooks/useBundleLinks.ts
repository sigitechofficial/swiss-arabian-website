"use client";

import { chromeNavLinks, useNavigation } from "@/features/navigation";
import { useMarket } from "@/providers/MarketProvider";
import { giftSetsHref } from "../utils/giftSetsHref";

/** Where the market keeps its bundles and gift sets, from its own menu. */
export function useBundleLinks(secondaryCtaHref: string | null | undefined) {
  const { marketId } = useMarket();
  const { chromeItems } = useNavigation(marketId || undefined);
  const links = [
    ...chromeNavLinks(chromeItems),
    ...chromeItems.flatMap((item) => (item.type === "mega" ? item.groups.flatMap((group) => group.links) : [])),
  ];
  // Not set by the CMS (undefined): the market's own gift sets collection.
  const giftHref = secondaryCtaHref === undefined ? giftSetsHref(links) : secondaryCtaHref;
  return {
    giftHref,
    /** The gift sets collection itself; null when the link goes anywhere else. */
    giftSlug: /^\/collections\/([^/?#]+)/.exec(giftHref ?? "")?.[1] ?? null,
  };
}
