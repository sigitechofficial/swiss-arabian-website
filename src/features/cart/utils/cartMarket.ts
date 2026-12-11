import { readZoneCookie } from "@/features/markets/utils/zoneCookie";
import { parseMarketLink } from "@/lib/site/marketLink";

/**
 * The market whose bag this page shows: the address segment (`/~KSA/...`), else the chosen market.
 * Each market has its own bag (lines and server cart id): on the brand's shared address every
 * market has the same origin, and one stored bag let the UAE bag show on the KSA site (QA-17).
 */
export function currentCartMarket(): string | null {
  if (typeof window === "undefined") return null;
  const code = parseMarketLink(window.location.pathname)?.zoneCode ?? readZoneCookie();
  return code ? code.trim().toUpperCase() : null;
}
