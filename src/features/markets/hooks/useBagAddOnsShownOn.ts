"use client";

import { useUiStore } from "@/stores/useUiStore";
import { useStorefrontMarkets } from "./useStorefrontMarkets";

/**
 * Whether the shopper's market shows its "Don't miss this" rail on a page (admin → Markets → Bag &
 * checkout add-ons), so a page does not keep a place for a rail that is switched off. True until the
 * market list has loaded, and when the API omits it: the rail's own answer decides what shows.
 */
export function useBagAddOnsShownOn(placement: "bag" | "checkout"): boolean {
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode);
  const { data } = useStorefrontMarkets();
  const pages = data?.markets.find((market) => market.zoneCode === zoneCode)?.bagAddOns;
  return (placement === "bag" ? pages?.showOnBag : pages?.showAtCheckout) !== false;
}
