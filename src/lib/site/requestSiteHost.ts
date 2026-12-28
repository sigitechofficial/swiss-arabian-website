import { storefrontHostFromHeaderValues } from "@/lib/api/storefrontHost";
import { getBrandConfig } from "@/lib/brand";
import { redirectHost } from "@/lib/seo/storedRedirects";
import { localStorefrontForHost } from "@/lib/storefront/localStorefront";
import { lookupSite } from "./siteRegistry";

/**
 * The website address a request came to, for server code outside the page tree
 * (the 404 for an address no route matches). Same rule as the proxy: an address
 * in the backend's address table that belongs to this deployment's brand.
 * Anything else (an unknown or forged Host, the backend unreachable) is null,
 * so another brand's settings never render in this brand's pages.
 * Locally an alias (sp.localhost) stays the alias: it names the brand, its shop host does not.
 */
export async function verifiedRequestSiteHost(incoming: Headers): Promise<string | null> {
  const host = redirectHost(incoming);
  if (!host) return null;
  const lookup = await lookupSite(host);
  if (lookup.status !== "known") return null;
  const live = storefrontHostFromHeaderValues(incoming.get("x-forwarded-host"), incoming.get("host"));
  if (lookup.site.brandCode.trim().toUpperCase() !== getBrandConfig(live).code) return null;
  return localStorefrontForHost(live) ? live : host;
}
