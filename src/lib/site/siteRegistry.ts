import { env } from "@/lib/config/env";
import { backendGateHeaders } from "@/lib/site/edge";
import type { StoreSchema } from "@/lib/api/storeApi";

/**
 * Which website an address is, from the backend address table
 * (`GET /storefront/site`). The proxy uses it to serve only known addresses and
 * to send a brand's root domain (no market of its own) to a market website.
 * Edge-safe: plain fetch, in-memory cache per instance.
 */
/**
 * One market of the address's brand, as `GET /storefront/site` sends it: generated from the
 * backend's `StorefrontSiteMarketDto` (UAE-G454: the hand-written copy lacked the market's
 * currency and time zone). `onSharedAddress`: the brand's shared address serves this market (it
 * has no website of its own).
 */
export type SiteMarket = StoreSchema<"StorefrontSiteMarketDto">;

/**
 * The address and its brand (`StorefrontSiteDto`): its own market (null when it serves no single
 * market), the default market, the brand's root domain and shared address, and what the brand's
 * main address does with a visitor of another market (REDIRECT, SUGGEST, STAY).
 */
export type SiteInfo = StoreSchema<"StorefrontSiteDto">;

/** `known`: in the address table; `unknown`: 404; `unavailable`: backend not reachable. */
export type SiteLookup =
  | { status: "known"; site: SiteInfo }
  | { status: "unknown" }
  | { status: "unavailable" };

const TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 1_500;

type Entry = { at: number; lookup: SiteLookup; refreshing?: Promise<void> };
const cache = new Map<string, Entry>();

async function load(storefrontHost: string): Promise<SiteLookup> {
  const res = await fetch(`${env.apiBaseUrl}/storefront/site`, {
    headers: { "x-storefront-host": storefrontHost, ...backendGateHeaders() },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (res.status === 404) return { status: "unknown" };
  if (!res.ok) throw new Error(`site ${res.status}`);
  const json = (await res.json()) as { data?: SiteInfo } & Partial<SiteInfo>;
  const site = json.data ?? (json as SiteInfo);
  if (!site?.host || !Array.isArray(site.markets)) throw new Error("site: unexpected response");
  return { status: "known", site };
}

function refresh(storefrontHost: string, entry: Entry | undefined): Promise<void> {
  if (entry?.refreshing) return entry.refreshing;
  const refreshing = load(storefrontHost)
    .then((lookup) => {
      cache.set(storefrontHost, { at: Date.now(), lookup });
    })
    .catch(() => {
      // Keep the last good answer; retry after the TTL. Never cache an outage as "unknown".
      cache.set(storefrontHost, {
        at: Date.now(),
        lookup: entry && entry.lookup.status !== "unavailable" ? entry.lookup : { status: "unavailable" },
      });
    });
  cache.set(storefrontHost, {
    at: entry?.at ?? 0,
    lookup: entry?.lookup ?? { status: "unavailable" },
    refreshing,
  });
  return refreshing;
}

/**
 * The website for a storefront host. Waits only for the first load per address (requests that
 * arrive during it wait for the same one, never "unavailable" while the answer is on its way);
 * after that the cached answer is served and refreshed in the background.
 */
export async function lookupSite(storefrontHost: string): Promise<SiteLookup> {
  const key = storefrontHost.toLowerCase();
  let entry = cache.get(key);
  if (!entry || entry.lookup.status === "unavailable") {
    await refresh(key, entry);
    entry = cache.get(key);
  } else if (Date.now() - entry.at > TTL_MS) {
    void refresh(key, entry);
  }
  return entry?.lookup ?? { status: "unavailable" };
}

/** Test hook. */
export function clearSiteCache() {
  cache.clear();
}

/** Market codes are compared without case (a link may carry `kwt`). */
function sameCode(a: string | null | undefined, b: string | null | undefined): boolean {
  const code = a?.trim().toUpperCase();
  return Boolean(code) && code === b?.trim().toUpperCase();
}

/** The address's market with this code (codes compared without case). */
export function siteMarketFor(
  site: Pick<SiteInfo, "markets">,
  zoneCode: string | null | undefined,
): SiteMarket | undefined {
  return zoneCode ? site.markets.find((market) => sameCode(market.zoneCode, zoneCode)) : undefined;
}

/** The host of an address (`https://swissarabian.com` → `swissarabian.com`), lower-case. */
function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Whether this address is the brand's shared address (where the markets without
 * a website of their own live, at `/~CODE`): one with no market of its own, or
 * the brand's main address when it is a market's own website (swissarabian.com
 * for Global, the backend's `sharedSiteUrl`).
 */
export function isSharedAddress(
  site: Pick<SiteInfo, "siteMarketCode" | "host" | "sharedSiteUrl">,
): boolean {
  if (!site.siteMarketCode) return true;
  return hostOf(site.sharedSiteUrl) === site.host.trim().toLowerCase();
}

/**
 * Whether this address opens `zoneCode` itself at `/~CODE`: the brand's shared
 * address (isSharedAddress) serving a market that has no website of its own.
 */
export function servedHere(
  site: Pick<SiteInfo, "siteMarketCode" | "markets" | "host" | "sharedSiteUrl">,
  zoneCode: string | null | undefined,
): boolean {
  if (!isSharedAddress(site)) return false;
  const market = siteMarketFor(site, zoneCode);
  return Boolean(
    market && !market.storefrontUrl && market.onSharedAddress && market.zoneCode !== site.siteMarketCode,
  );
}

/**
 * Whether this address is the brand's main address and a market's own website at
 * once (swissarabian.com for Global): its rule for visitors of other markets
 * (`mainAddressVisitors`) applies.
 */
export function isMainMarketAddress(
  site: Pick<SiteInfo, "siteMarketCode" | "host" | "brandDomain">,
): boolean {
  const domain = site.brandDomain?.trim().toLowerCase();
  return Boolean(site.siteMarketCode && domain && domain === site.host.trim().toLowerCase());
}

/**
 * The visitor's market among `markets`, which hold only markets this visitor can be taken to (890): the
 * country's own market; one that serves many countries (Global, whose own country is nominal) only when the
 * country has no other. Of several alike: the brand's default market, else the lower code. The order the
 * server sends decides nothing. Undefined: no country, or none of these markets is for it.
 */
export function marketOfCountry(
  markets: readonly SiteMarket[],
  country: string | null | undefined,
  defaultMarketCode?: string | null,
): SiteMarket | undefined {
  const wanted = country?.trim().toUpperCase();
  if (!wanted) return undefined;
  const rank = (market: SiteMarket) =>
    (market.manyCountries ? 2 : 0) + (sameCode(market.zoneCode, defaultMarketCode) ? 0 : 1);
  return markets
    .filter((market) => market.countryCode.trim().toUpperCase() === wanted)
    .sort((a, b) => rank(a) - rank(b) || (a.zoneCode < b.zoneCode ? -1 : 1))[0];
}

/** Whether a visitor of this address can be taken to the market: its own website, or `/~CODE` here. */
function canOpen(site: SiteInfo, market: SiteMarket): boolean {
  return Boolean(market.storefrontUrl) || servedHere(site, market.zoneCode);
}

/**
 * The market a root domain (no market of its own) opens for a visitor: the market
 * they chose before (market cookie), else the market of their country, else the
 * brand's default market. Only markets that can be reached count: one with a
 * website of its own (the visitor is sent there) or one this address serves
 * (no website of its own: its `/~CODE` address here). A market that is neither
 * (an own address not live yet) is passed over. Null on a market website, and
 * when no market can be reached (older backends without `onSharedAddress` and no
 * market website: the address serves pages itself, e.g. locally).
 */
export function marketForVisitor(
  site: SiteInfo,
  visitor: { zoneCode?: string | null; country?: string | null },
): SiteMarket | null {
  if (site.siteMarketCode) return mainAddressVisitorMarket(site, visitor);
  const candidates = site.markets.filter((market) => canOpen(site, market));
  if (!candidates.length) return null;
  return (
    siteMarketFor({ markets: candidates }, visitor.zoneCode) ??
    marketOfCountry(candidates, visitor.country, site.defaultMarketCode) ??
    siteMarketFor({ markets: candidates }, site.defaultMarketCode) ??
    candidates.find((market) => market.storefrontUrl) ??
    candidates[0] ??
    null
  );
}

/**
 * On the brand's main address that is a market's own website (swissarabian.com for
 * Global), with the brand's rule REDIRECT: the visitor's market (their choice, else
 * their country) when it is another one that can be reached (its website, or its
 * `/~CODE` address here). Null keeps them on this market's pages: the rule is
 * SUGGEST (the country banner) or STAY, their market is this one, or none applies.
 */
function mainAddressVisitorMarket(
  site: SiteInfo,
  visitor: { zoneCode?: string | null; country?: string | null },
): SiteMarket | null {
  if (!isMainMarketAddress(site) || site.mainAddressVisitors !== "REDIRECT") return null;
  // This address's own market counts too: the visitor is there already.
  const candidates = site.markets.filter(
    (market) => market.zoneCode === site.siteMarketCode || canOpen(site, market),
  );
  const pick =
    siteMarketFor({ markets: candidates }, visitor.zoneCode) ??
    marketOfCountry(candidates, visitor.country, site.defaultMarketCode);
  if (!pick || pick.zoneCode === site.siteMarketCode) return null;
  // Its own website is this address (a stale address table): stay.
  return hostOf(pick.storefrontUrl) !== site.host.trim().toLowerCase() ? pick : null;
}

/** The market website a root domain sends the visitor to (see marketForVisitor); null keeps them here. */
export function marketSiteForVisitor(
  site: SiteInfo,
  visitor: { zoneCode?: string | null; country?: string | null },
): string | null {
  return marketForVisitor(site, visitor)?.storefrontUrl ?? null;
}

/**
 * The market of the visitor's country among the markets this address offers:
 * every brand market on an address that serves several (markets switch on the
 * page), the address's own market and the markets with a website of their own on
 * a market website (switching goes there). Null: no country, or no market for it
 * (the country is not one of the brand's markets).
 */
export function marketForCountry(
  site: Pick<SiteInfo, "siteMarketCode" | "markets" | "sharedSiteUrl"> &
    Partial<Pick<SiteInfo, "host" | "brandDomain" | "mainAddressVisitors" | "defaultMarketCode">>,
  country: string | null,
): string | null {
  if (!country) return null;
  // The main address with the rule STAY suggests nothing (the client's choice).
  if (
    site.mainAddressVisitors === "STAY" &&
    site.host &&
    isMainMarketAddress({ siteMarketCode: site.siteMarketCode, host: site.host, brandDomain: site.brandDomain ?? null })
  ) {
    return null;
  }
  // On a market website: its own market, the markets with a website of their own
  // and those the brand's shared address serves (switching goes there).
  const offered = site.siteMarketCode
    ? site.markets.filter(
        (m) =>
          m.zoneCode === site.siteMarketCode ||
          m.storefrontUrl ||
          (m.onSharedAddress && site.sharedSiteUrl),
      )
    : site.markets;
  // A market with no address yet is passed over while the country has another one; its only market is
  // still offered (the address then draws it itself, e.g. locally).
  const routed = offered.filter((m) => m.zoneCode === site.siteMarketCode || m.storefrontUrl || m.onSharedAddress);
  const market =
    marketOfCountry(routed, country, site.defaultMarketCode) ?? marketOfCountry(offered, country, site.defaultMarketCode);
  return market?.zoneCode ?? null;
}

/**
 * The market a first visit to an address that serves several markets starts in:
 * the visitor's country's market, only when they have no market yet (a saved
 * market, chosen or set by an earlier visit, always wins). Market websites and
 * root domains that send visitors on never need one.
 */
export function firstVisitMarket(
  site: Pick<SiteInfo, "siteMarketCode">,
  visitor: { savedZone: string | null; countryMarket: string | null },
): string | null {
  if (site.siteMarketCode || visitor.savedZone) return null;
  return visitor.countryMarket;
}
