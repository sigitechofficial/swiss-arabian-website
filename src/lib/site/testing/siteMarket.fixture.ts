import type { SiteMarket } from "../siteRegistry";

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
    languages: ["en"],
    timeZone: null,
    currencyCode: TEST_MARKET_CURRENCY[market.zoneCode] ?? "AED",
    ...market,
  };
}
