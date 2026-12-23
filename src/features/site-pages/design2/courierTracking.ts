import type { CmsLink } from "@/features/cms/types/cmsHome.types";
import { resolveCmsLink } from "@/features/cms/utils/resolveCmsLink";
import { loadServerMarkets } from "@/lib/seo/serverMarket";
import type { D2Courier } from "./D2CourierLookup";
import type { D2Section } from "./sitePageSections";

/** The address of "Track with courier" (a Design 2 only page). */
export const COURIER_PAGE_PATH = "/track-with-courier";

/** The market's couriers that have a tracking address (admin Shipping partners). */
export async function marketTrackingCouriers(zoneCode: string): Promise<D2Courier[]> {
  const market = (await loadServerMarkets())?.markets.find((item) => item.zoneCode === zoneCode);
  return (market?.delivery?.couriers ?? []).flatMap((courier) =>
    courier.trackingUrlTemplate
      ? [{ partnerCode: courier.partnerCode, name: courier.name, trackingUrlTemplate: courier.trackingUrlTemplate }]
      : [],
  );
}

/** Whether a section links to the courier page. */
export function linksToCourierPage(sections: readonly D2Section[]): boolean {
  return sections.some(
    (section) =>
      section.type === "LINK_CARDS" &&
      section.config.items.some((item) => resolveCmsLink(item.link as CmsLink) === COURIER_PAGE_PATH),
  );
}

/**
 * Leaves out links to the courier page, for a market where it cannot help (not published in
 * Design 2, or no courier with a tracking address): it would only send the shopper back to order
 * tracking. A link list left empty goes too.
 */
export function withoutCourierLinks(sections: readonly D2Section[]): D2Section[] {
  return sections.flatMap((section): D2Section[] => {
    if (section.type !== "LINK_CARDS") return [section];
    const items = section.config.items.filter((item) => resolveCmsLink(item.link as CmsLink) !== COURIER_PAGE_PATH);
    if (items.length === section.config.items.length) return [section];
    return items.length ? [{ ...section, config: { ...section.config, items } }] : [];
  });
}
