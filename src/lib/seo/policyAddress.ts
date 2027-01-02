import { env } from "@/lib/config/env";
import { backendGateHeaders } from "@/lib/site/edge";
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
 * Every brand (897): the same policy has an address of Shopify (`/policies/privacy-policy`) and one of
 * the store's own pages (`/pages/privacy-policy`), and a market shows one of them. The backend says where
 * the others go (`oldPolicies`), so this site, its links and the admin's link check agree.
 *
 * Answers are kept per website address and market for a few minutes, like product addresses.
 */

const TTL_MS = 5 * 60_000;
const MAX_ENTRIES = 500;
const FETCH_TIMEOUT_MS = 1_500;

type Answer = { policies: MarketPolicies; oldPolicies: Record<string, string> };
type Entry = Answer & { until: number };

/** Addresses a policy can have: only these are asked about. */
const MAY_BE_POLICY = /^\/(?:(?:pages|policies)\/)?[^/]*(?:polic|terms|legal-notice|contact-information)[^/]*$/;

const readOldPolicies = (raw: unknown): Record<string, string> =>
  raw && typeof raw === "object" && !Array.isArray(raw)
    ? Object.fromEntries(
        Object.entries(raw).filter(
          (entry): entry is [string, string] =>
            typeof entry[1] === "string" && entry[1].startsWith("/") && !entry[1].startsWith("//"),
        ),
      )
    : {};
const cache = new Map<string, Entry>();

/** Test hook. */
export function clearPolicyAddressCache() {
  cache.clear();
}

/** The market's policy pages; undefined when the backend could not answer (nothing cached). */
async function lookupPolicies(
  storefrontHost: string,
  zoneCode: string | null,
): Promise<Answer | undefined> {
  const zone = zoneCode ? `?zoneCode=${encodeURIComponent(zoneCode)}` : "";
  try {
    const res = await fetch(`${env.apiBaseUrl}/storefront/website/pages${zone}`, {
      headers: { "x-storefront-host": storefrontHost, ...backendGateHeaders(), accept: "application/json" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return undefined;
    const json = (await res.json().catch(() => null)) as { data?: { policies?: unknown; oldPolicies?: unknown } } | null;
    if (!json?.data) return undefined;
    return { policies: readMarketPolicies(json.data.policies), oldPolicies: readOldPolicies(json.data.oldPolicies) };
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
  const address = barePath(input.pathname);
  if (!kind && !MAY_BE_POLICY.test(address)) return null;

  const key = `${input.storefrontHost}|${input.zoneCode ?? ""}`;
  const now = Date.now();
  let entry = cache.get(key);
  if (!entry || entry.until < now) {
    const answer = await lookupPolicies(input.storefrontHost, input.zoneCode);
    if (answer === undefined) return null;
    entry = { ...answer, until: now + TTL_MS };
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, entry);
  }
  // The page staff named for the kind, else where the backend sends this very address.
  const target = (kind && entry.policies[kind]) ?? entry.oldPolicies[address];
  if (!target) return null;
  // The published page lives at the requested address: serve it, never redirect to itself.
  if (sameAddress(target, input.pathname)) return null;
  const prefix = localePrefixOf(input.pathname);
  return prefix ? internalLocalePath(target, prefix) : target;
}

/** Two addresses of the same page, whatever their language prefix or trailing slash. */
function sameAddress(a: string, b: string): boolean {
  return barePath(a) === barePath(b);
}

/** Without language, question mark and last slash, in small letters. */
function barePath(path: string): string {
  return (stripLocalePrefix(path.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/").toLowerCase();
}
