import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { headers } from "next/headers";
import { appEnv } from "@/lib/config/runtime";
import { buildPageDesigns, chooseDesign, designPreviewAllowed, PAGE_DESIGN_PREVIEW_HEADER, type PageKey } from "./pageDesigns.core";
import { loadSiteIntegrations } from "./siteIntegrations";

export { PAGE_KEYS, buildPageDesigns, chooseDesign, designPreviewAllowed, type PageKey } from "./pageDesigns.core";

/**
 * Server components: the design this request's page shows (Website → Page designs), for the
 * address and market of the request. Design 1 when nothing else is chosen or the backend is down.
 */
export async function pageDesign(pageKey: PageKey): Promise<number> {
  const [host, market] = await Promise.all([resolveStorefrontHost(), resolveRequestCatalogMarket()]);
  const integrations = await loadSiteIntegrations(host, market.zoneCode || null);
  return chooseDesign(pageKey, integrations.pageDesigns, buildPageDesigns(), await previewDesign());
}

/** `?design=N` on this computer and the dev site (the footer's v2 links): that design, if the build carries it. */
async function previewDesign(): Promise<number | null> {
  if (!designPreviewAllowed(appEnv())) return null;
  const value = Number((await headers()).get(PAGE_DESIGN_PREVIEW_HEADER));
  return Number.isInteger(value) && value > 0 ? value : null;
}
