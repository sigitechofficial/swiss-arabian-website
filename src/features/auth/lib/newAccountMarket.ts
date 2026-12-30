import { resolveStorefrontContext, toAuthZoneCode } from "@/lib/storefront/context";
import { useUiStore } from "@/stores/useUiStore";

/** The market a new account belongs to: the one the shopper is in. Null while none is known. */
export function newAccountMarket(): { zoneCode: string; salesChannelCode?: string } | null {
  const saved = useUiStore.getState();
  const zoneCode = toAuthZoneCode(saved.catalogContext?.zoneCode || saved.selectedMarketId);
  if (!zoneCode) return null;
  const context = resolveStorefrontContext({ zoneCode });
  return { zoneCode: context.zoneCode || zoneCode, salesChannelCode: context.salesChannelCode || undefined };
}
