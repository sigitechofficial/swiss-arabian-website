import type { SiteInfo, SiteMarket } from "../siteRegistry";

/** Each test market's currency, as admin Market → Basics holds it. */
const TEST_MARKET_CURRENCY: Record<string, string> = {
  URD1: "AED",
  KSA: "SAR",
  QAT: "QAR",
  QTR: "QAR",
  KWT: "KWD",
  OMN: "OMR",
};

/**
 * One market of `GET /storefront/site` for tests: the backend always sends every field of
 * `StorefrontSiteMarketDto` (UAE-G454), so a test names only what it is about and the rest takes
 * a market with no website of its own, not on the shared address, English only.
 */
export function siteMarket(
  market: Pick<SiteMarket, "zoneCode" | "countryCode"> & Partial<SiteMarket>,
): SiteMarket {
  return {
    storefrontUrl: null,
    onSharedAddress: false,
    manyCountries: false,
    languages: ["en"],
    timeZone: null,
    currencyCode: TEST_MARKET_CURRENCY[market.zoneCode] ?? "AED",
    ...market,
  };
}

/**
 * The answer of `GET /storefront/site` for tests: every field of `StorefrontSiteDto`. A test names
 * the address, its market and markets; the rest takes an address under no root domain, a brand
 * with no live shared address, and the main-address rule SUGGEST (the country banner).
 */
export function siteInfo(
  site: Pick<SiteInfo, "host" | "brandCode" | "storefrontCode" | "siteMarketCode" | "defaultMarketCode" | "markets"> &
    Partial<SiteInfo>,
): SiteInfo {
  return {
    brandDomain: null,
    sharedSiteUrl: null,
    mainAddressVisitors: "SUGGEST",
    ...site,
  };
}
