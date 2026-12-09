import type { TrackingProof } from "../api/orderTracking.service";

/**
 * What proves a guest's order on this device (UAE-G716), kept per order number:
 * - the signed link from the order email, or the access token the checkout kept: local storage
 *   (they open only this order and carry nothing personal);
 * - the email or phone the shopper typed: this tab only (session storage), since it is personal.
 * A token stored by an older build (`sa_order_token_<number>`) still counts.
 */
const LOCAL_KEY = (orderNumber: string) => `sa_order_proof_${orderNumber}`;
const SESSION_KEY = (orderNumber: string) => `sa_order_contact_${orderNumber}`;
const LEGACY_TOKEN_KEY = (orderNumber: string) => `sa_order_token_${orderNumber}`;

function storage(kind: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function key(orderNumber: string): string {
  return orderNumber.trim().toUpperCase();
}

export function storeTrackingProof(orderNumber: string, proof: TrackingProof): void {
  const number = key(orderNumber);
  if (!number) return;
  try {
    if ("contact" in proof) storage("session")?.setItem(SESSION_KEY(number), proof.contact);
    else storage("local")?.setItem(LOCAL_KEY(number), JSON.stringify(proof));
  } catch {
    // Storage full or blocked: the shopper is asked again next time.
  }
}

function parseStored(raw: string | null): TrackingProof | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    if (typeof value.link === "string" && value.link) return { link: value.link };
    if (typeof value.orderAccessToken === "string" && value.orderAccessToken) {
      return { orderAccessToken: value.orderAccessToken };
    }
  } catch {
    // Not ours: ignored.
  }
  return null;
}

/** The proof kept for this order on this device, best first, or null. */
export function readTrackingProof(orderNumber: string): TrackingProof | null {
  const number = key(orderNumber);
  if (!number) return null;
  const stored = parseStored(storage("local")?.getItem(LOCAL_KEY(number)) ?? null);
  if (stored) return stored;
  const legacy =
    storage("local")?.getItem(LEGACY_TOKEN_KEY(number)) ??
    storage("local")?.getItem(LEGACY_TOKEN_KEY(orderNumber.trim()));
  if (legacy) return { orderAccessToken: legacy };
  const contact = storage("session")?.getItem(SESSION_KEY(number));
  return contact ? { contact } : null;
}

/** For query keys: which proof, without the personal value itself. */
export function trackingProofKind(proof: TrackingProof | null): string {
  if (!proof) return "account";
  return Object.keys(proof)[0] ?? "account";
}
