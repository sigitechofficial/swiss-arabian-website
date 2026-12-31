import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { chooseDesign, type PageKey } from "./pageDesigns.core";
import { readSiteIntegrations } from "./siteIntegrations";

export { PAGE_KEYS, buildPageDesigns, chooseDesign, designPreviewAllowed, type PageKey } from "./pageDesigns.core";

/**
 * Server components: the design this request's page shows (Website → Page designs), for the
 * address and market of the request. Design 1 when nothing else is chosen. A failed read is thrown: a
 * stored page keeps its last good copy instead of changing design, or being "not found", for minutes.
 * Never reads the request headers: home and collection pages are prerendered (ISR). The team's
 * previews of a design the market has not switched on have their own routes (/preview/design-2).
 */
export async function pageDesign(pageKey: PageKey): Promise<number> {
  const [host, market] = await Promise.all([resolveStorefrontHost(), resolveRequestCatalogMarket()]);
  const integrations = await readSiteIntegrations(host, market.zoneCode || null);
  return chooseDesign(pageKey, integrations.pageDesigns);
}

/** For pages that are never stored (bag, account): Design 1 while the choice cannot be read. */
export function pageDesignOrFirst(pageKey: PageKey): Promise<number> {
  return pageDesign(pageKey).catch(() => 1);
}
