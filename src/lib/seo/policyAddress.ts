import { env } from "@/lib/config/env";
import { internalLocalePath, localePrefixOf, stripLocalePrefix } from "@/lib/i18n/localePath";
import { getBrandConfig } from "@/lib/brand";
import { shopifyLegacyPolicy } from "@/lib/seo/shopifyLegacyRedirects";
import { readMarketPolicies, type MarketPolicies } from "@/features/site-pages/api/sitePages.service";

/**
 * Old Shopify policy addresses (`/policies/privacy-policy`, `/return-policy`, …) go to the page the
 * market publishes for that kind of policy (UAE-G457): the backend's `policies` map in the pages
 * answer, one published page per market and kind. A market that publishes none of that kind gets
 * no redirect (the address 404s); a handle is never guessed.
 *
 * Answers are kept per website address and market for a few minutes, like product addresses.
 */

const TTL_MS = 5 * 60_000;
const MAX_ENTRIES = 500;
const FETCH_TIMEOUT_MS = 1_500;

type Entry = { policies: MarketPolicies; until: number };
const cache = new Map<string, Entry>();

/** Test hook. */
export function clearPolicyAddressCache() {
  cache.clear();
}

/** The market's policy pages; undefined when the backend could not answer (nothing cached). */
async function lookupPolicies(
  storefrontHost: string,
  zoneCode: string | null,
): Promise<MarketPolicies | undefined> {
  const zone = zoneCode ? `?zoneCode=${encodeURIComponent(zoneCode)}` : "";
  try {
    const res = await fetch(`${env.apiBaseUrl}/storefront/website/pages${zone}`, {
      headers: { "x-storefront-host": storefrontHost, accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return undefined;
    const json = (await res.json().catch(() => null)) as { data?: { policies?: unknown } } | null;
    if (!json?.data) return undefined;
    return readMarketPolicies(json.data.policies);
  } catch (error) {
    // Not cached: the address is served as it is this time and asked again on the next request.
    console.error(
      `[policyAddress] policies of ${zoneCode ?? "(no market)"} on ${storefrontHost} could not be read`,
      error instanceof Error ? error.message : error,
    );
    return undefined;
  }
}

/**
 * Where an old policy address goes in this market, or null: not a policy address, the market
 * publishes no page of that kind, the page it publishes keeps this very address (a page imported
 * from Shopify keeps `/policies/<handle>`: redirecting would loop, UAE-G937), or the backend could
 * not answer (then the address is served as it is and nothing is cached, so the next request asks
 * again).
 */
export async function policyAddressRedirect(input: {
  pathname: string;
  storefrontHost: string;
  zoneCode: string | null;
  brandCode?: string;
}): Promise<string | null> {
  const kind = shopifyLegacyPolicy(input.pathname, input.brandCode ?? getBrandConfig().code);
  if (!kind) return null;

  const key = `${input.storefrontHost}|${input.zoneCode ?? ""}`;
  const now = Date.now();
  let entry = cache.get(key);
  if (!entry || entry.until < now) {
    const policies = await lookupPolicies(input.storefrontHost, input.zoneCode);
    if (policies === undefined) return null;
    entry = { policies, until: now + TTL_MS };
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, entry);
  }
  const target = entry.policies[kind];
  if (!target) return null;
  // The published page lives at the requested address: serve it, never redirect to itself.
  if (sameAddress(target, input.pathname)) return null;
  const prefix = localePrefixOf(input.pathname);
  return prefix ? internalLocalePath(target, prefix) : target;
}

/** Two addresses of the same page, whatever their language prefix or trailing slash. */
function sameAddress(a: string, b: string): boolean {
  const bare = (path: string) => stripLocalePrefix(path.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  return bare(a).toLowerCase() === bare(b).toLowerCase();
}
