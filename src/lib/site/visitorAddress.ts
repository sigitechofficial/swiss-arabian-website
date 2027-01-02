import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { backendGateHeaders, trustedEdgeIds } from "./edge";

/**
 * Whose call it is that the website passes on to the backend (UAE-G1658).
 *
 * Without this the backend sees the website's own address for every shopper, and all of them
 * share one rate limit. `x-visitor-address: v1;<unix seconds>;<address>;<signature>`, signed with
 * SITE_REVALIDATE_SECRET (own purpose word); the backend believes only a signed one
 * (src/common/http/website-visitor.ts there, same test line on both sides).
 */
export const VISITOR_ADDRESS_HEADER = "x-visitor-address";
const MIN_SECRET_LENGTH = 32;

export function visitorAddressSignature(secret: string, timestamp: string, address: string): string {
  return createHmac("sha256", secret).update(`visitor-address.${timestamp}.${address}`).digest("hex");
}

/** `203.0.113.7:51234`, `[2001:db8::7]:443` and `::ffff:203.0.113.7` as the plain address. */
function plainAddress(entry: string | undefined): string | null {
  const value = (entry ?? "")
    .trim()
    .replace(/^\[([^\]]+)\](?::\d+)?$/, "$1")
    .replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1")
    .replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");
  return isIP(value) ? value : null;
}

/**
 * The visitor's address by its place in X-Forwarded-For, where each proxy adds the address it saw
 * at the end: behind Front Door the last is Front Door's own and the one before it the visitor's;
 * without one, the last. What a visitor writes stands further left and is never used.
 */
export function visitorAddress(headers: Headers, edgeIds = process.env.TRUSTED_EDGE_IDS): string | null {
  const seen = (headers.get("x-forwarded-for") ?? "").split(",");
  return plainAddress(seen[seen.length - (trustedEdgeIds(edgeIds).length ? 2 : 1)]);
}

/** Makes a visitor's headers ready for the backend: Front Door's id, and the visitor's signed address. */
export function nameVisitor(headers: Headers, from: Headers = headers, now = Date.now()): Headers {
  const address = visitorAddress(from);
  headers.delete(VISITOR_ADDRESS_HEADER);
  for (const [name, value] of Object.entries(backendGateHeaders())) headers.set(name, value);
  const secret = process.env.SITE_REVALIDATE_SECRET?.trim() ?? "";
  if (address && secret.length >= MIN_SECRET_LENGTH) {
    const timestamp = String(Math.floor(now / 1000));
    headers.set(
      VISITOR_ADDRESS_HEADER,
      `v1;${timestamp};${address};${visitorAddressSignature(secret, timestamp, address)}`,
    );
  }
  return headers;
}
