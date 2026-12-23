import { loadServerMarkets } from "@/lib/seo/serverMarket";
import type { D2Courier } from "./D2CourierLookup";

/** The market's couriers that have a tracking address (admin Shipping partners). */
export async function marketTrackingCouriers(zoneCode: string): Promise<D2Courier[]> {
  const market = (await loadServerMarkets())?.markets.find((item) => item.zoneCode === zoneCode);
  return (market?.delivery?.couriers ?? []).flatMap((courier) =>
    courier.trackingUrlTemplate
      ? [{ partnerCode: courier.partnerCode, name: courier.name, trackingUrlTemplate: courier.trackingUrlTemplate }]
      : [],
  );
}
