/**
 * Dates and times are shown in the market's time zone, so the server render,
 * the browser and the emails agree (a Kuwait order reads Kuwait time wherever the
 * shopper's device is set). The time zone is the one saved on the market in the
 * admin (Market → Basics), sent by `/storefront/markets` as `timeZone`; it is never
 * guessed from the country (a Global market keeps Dubai time, a country can span
 * several zones). Components read it with `useMarketTimeZone()`
 * (MarketTimeZoneProvider), which the root layout sets from the page's market.
 */

/** The clock used when a page has no market or its market has none saved: neutral UTC, never another market's. */
export const NO_MARKET_TIME_ZONE = "UTC";

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(0);
    return true;
  } catch {
    return false;
  }
}

/** The market's saved time zone when it is a valid IANA name, else UTC. */
export function marketTimeZone(saved?: string | null): string {
  const zone = saved?.trim() ?? "";
  return zone && isTimeZone(zone) ? zone : NO_MARKET_TIME_ZONE;
}
