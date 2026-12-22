import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { chooseDesign, type PageKey } from "./pageDesigns.core";
import { loadSiteIntegrations } from "./siteIntegrations";

export { PAGE_KEYS, buildPageDesigns, chooseDesign, type PageKey } from "./pageDesigns.core";

/**
 * Server components: the design this request's page shows (Website → Page designs), for the
 * address and market of the request. Design 1 when nothing else is chosen or the backend is down.
 */
export async function pageDesign(pageKey: PageKey): Promise<number> {
  const [host, market] = await Promise.all([resolveStorefrontHost(), resolveRequestCatalogMarket()]);
  const integrations = await loadSiteIntegrations(host, market.zoneCode || null);
  return chooseDesign(pageKey, integrations.pageDesigns);
}
