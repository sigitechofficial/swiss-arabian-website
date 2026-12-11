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

/** A server cart: its market is `context.zoneCode`. */
type CartOfAMarket = { context?: { zoneCode?: string | null } | null };

/** The market a server cart belongs to, in the form the storage keys use. */
export function marketOfCart(cart: CartOfAMarket): string | null {
  const code = cart.context?.zoneCode?.trim().toUpperCase();
  return code || null;
}

/**
 * Whether a server cart is this page's market's bag. A reply can belong to another market: one
 * asked for before the market was settled, or still in flight while the shopper switched. Such a
 * cart is kept under its own market and never shown or saved as this market's bag (QA-17).
 */
export function isCurrentMarketCart(cart: CartOfAMarket): boolean {
  const here = currentCartMarket();
  const owner = marketOfCart(cart);
  return !here || !owner || here === owner;
}
