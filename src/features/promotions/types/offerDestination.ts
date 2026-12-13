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
