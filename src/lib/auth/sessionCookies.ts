import { getBrandConfig } from "@/lib/brand";

/**
 * The shopper's sign-in lives in two first-party cookies set by the website's own server
 * (DECISIONS #11, UAE-G369), never in storage a page script can read:
 *
 * - `refresh`: the refresh token. httpOnly, Secure, SameSite=Lax, only sent to the website's
 *   sign-in routes (`REFRESH_COOKIE_PATH`), which read it and never forward it.
 * - `signedIn`: "1" while that cookie exists, with the same lifetime. It holds nothing secret;
 *   page scripts read it to know a session can be restored (one refresh on load, the Insider
 *   head script waiting for the profile) without seeing the token.
 *
 * The access token is kept in memory only (src/lib/auth/token.ts).
 *
 * Both are host-only cookies (no Domain), so each address keeps its own session, as before.
 * Their names carry the brand so two brands' local servers on `localhost` never share one.
 */
export type SessionCookieNames = { refresh: string; signedIn: string };

/** The browser's sign-in calls (`/storefront/auth/*`): the only requests the refresh cookie goes with. */
export const REFRESH_COOKIE_PATH = "/storefront/auth";

export function sessionCookieNames(brandCode: string): SessionCookieNames {
  const brand =
    brandCode
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "shop";
  return { refresh: `sa_session_${brand}`, signedIn: `sa_signed_in_${brand}` };
}

/** The names for an address (its brand). */
export function sessionCookieNamesForHost(
  host: string | null | undefined,
): SessionCookieNames {
  return sessionCookieNames(getBrandConfig(host).code);
}

/** Reads a cookie from a `Cookie` header or `document.cookie`. */
export function readCookie(
  cookieHeader: string | null | undefined,
  name: string,
): string | null {
  for (const part of (cookieHeader ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const value = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}
