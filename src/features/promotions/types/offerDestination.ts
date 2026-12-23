/**
 * Where an offer sends the shopper, decided by the server for every surface (O4): its own page,
 * a product list (O5), or nowhere. The website never builds `/offers/<code>` by itself.
 */
export type OfferDestination =
  | { kind: "page"; path: string }
  | { kind: "list"; path: string }
  | { kind: "none"; path: null };

export const NO_DESTINATION: OfferDestination = { kind: "none", path: null };

/** The server's destination; an older server's `shopOfferAvailable`/`shopOfferPath` as a page. */
export function readOfferDestination(
  value: unknown,
  legacy?: { shopOfferAvailable?: unknown; shopOfferPath?: unknown },
): OfferDestination | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const row = value as Record<string, unknown>;
    const path = typeof row.path === "string" && row.path.startsWith("/") ? row.path : null;
    if ((row.kind === "page" || row.kind === "list") && path) return { kind: row.kind, path };
    if (row.kind === "none") return NO_DESTINATION;
  }
  if (legacy) {
    const path = typeof legacy.shopOfferPath === "string" && legacy.shopOfferPath.startsWith("/") ? legacy.shopOfferPath : null;
    return legacy.shopOfferAvailable === true && path ? { kind: "page", path } : NO_DESTINATION;
  }
  return null;
}

/**
 * The words on an offer's shop button, one rule for every surface in both brands (2026-12-18):
 * its own page is where the pieces are put together (the server's "Build your bundle" / "Choose
 * your pieces"); a list (its products, or a collection) is "Shop the offer"; no destination, no
 * button. Before, each surface had its own fallback ("Build a set", "Choose your pieces", "Shop
 * the offer") for the same offer.
 */
export function offerButtonLabel(
  destination: OfferDestination,
  serverLabel: string | null | undefined,
  t: (key: "promo.choosePieces" | "promo.shopOffer") => string,
): string | null {
  if (destination.kind === "page") return serverLabel?.trim() || t("promo.choosePieces");
  if (destination.kind === "list") return t("promo.shopOffer");
  return null;
}

/**
 * True when the offer's destination is the page the shopper is on (an offer whose button opens
 * its collection, shown in that collection's grid). Its button would reload the same page (Azure
 * dev 2026-12-23: "Buy 3, pay for 2" in Concentrated Perfume Oils linked to that list), so the
 * tile shows no button there. `pathname` is the browser's, with the market and language prefix.
 * A destination with a query (`/products?offer=…`) is never matched by the path alone.
 */
export function offerLeadsHere(destination: OfferDestination, pathname: string | null | undefined): boolean {
  const path = destination.path;
  if (!path || !pathname || path.includes("?")) return false;
  const trim = (value: string) => (value.length > 1 ? value.replace(/\/+$/, "") : value);
  const here = trim(pathname);
  const target = trim(path);
  return here === target || here.endsWith(target);
}
