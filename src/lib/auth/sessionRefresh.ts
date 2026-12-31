import { env } from "@/lib/config/env";
import { resolveStorefrontHost } from "@/lib/api/storefrontHost";
import {
  accessTokenGeneration,
  getAccessToken,
  hasStoredSession,
  legacyRefreshToken,
  removeLegacyTokens,
  setAccessToken,
} from "./token";

/*
 * Restoring and refreshing the shopper's session: the one place that asks for a new access token.
 * Apart from the API client, so what the client itself uses (the tracker) can use it too without the
 * two importing each other.
 */

/**
 * How a session refresh ended: a new token, the refresh token refused (the
 * session is over), or the server not reached / failing (the session may still
 * be good: never sign the shopper out for that).
 */
export type RefreshOutcome = "refreshed" | "rejected" | "unreachable";

let refreshInFlight: Promise<RefreshOutcome> | null = null;
/** True once this page's first session refresh has ended, whatever its outcome. */
let sessionRestoreSettled = false;

/**
 * One refresh at a time across all tabs of this address (Web Locks, where the
 * browser has them): the refresh token rotates, so two tabs refreshing with the same
 * cookie at once could leave the browser holding the replaced one.
 */
async function withRefreshLock<T>(work: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (!locks?.request) return work();
  return locks.request("sa-storefront-refresh", work) as Promise<T>;
}

/**
 * A new access token from the website's refresh route. The refresh token is the
 * httpOnly cookie the website's server reads (UAE-G369): the page sends none, except
 * once to move a session an older version of the website kept in localStorage.
 *
 * One at a time: every caller of this page (the session bootstrap, a refused API call, the tracker)
 * shares the refresh already on its way.
 */
export async function refreshAccessToken(): Promise<RefreshOutcome> {
  if (refreshInFlight) return refreshInFlight;

  const seen = accessTokenGeneration();
  refreshInFlight = withRefreshLock(async (): Promise<RefreshOutcome> => {
    // Another tab refreshed, signed in or signed out while this one waited: use that.
    if (accessTokenGeneration() !== seen) return getAccessToken() ? "refreshed" : "rejected";
    const legacy = legacyRefreshToken();
    if (!legacy && !hasStoredSession()) return "rejected";

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const storefrontHost = await resolveStorefrontHost();
      if (storefrontHost) headers["x-storefront-host"] = storefrontHost;
      const res = await fetch(`${env.apiBaseUrl}/storefront/auth/refresh`, {
        method: "POST",
        headers,
        credentials: "same-origin",
        body: JSON.stringify(legacy ? { refreshToken: legacy } : {}),
      });
      // 5xx and rate limits say nothing about the session.
      if (res.status >= 500 || res.status === 429) return "unreachable";
      // Exchanged or refused: either way the old localStorage copy is done with.
      removeLegacyTokens();
      if (!res.ok) return "rejected";
      const json = (await res.json()) as {
        success: boolean;
        data?: { token?: { accessToken: string }; accessToken?: string };
      };
      const access = json.data?.token?.accessToken ?? json.data?.accessToken;
      if (!json.success || !access) return "rejected";
      setAccessToken(access);
      return "refreshed";
    } catch {
      // Offline, connection reset, unreadable reply.
      return "unreachable";
    }
  }).finally(() => {
    refreshInFlight = null;
    sessionRestoreSettled = true;
  });

  return refreshInFlight;
}

/**
 * Waits, on a new page, until the session this browser holds has been restored (the access token
 * is in memory only, so a new page has none until the refresh route answers). Immediate when there
 * is no stored session, a token is already here, on the server, or once the first restore ended
 * (signed in, refused, or the server not reached: then the call goes as it is). Shares the
 * single refresh the session bootstrap (AuthSessionProvider) starts.
 */
export async function awaitSessionReady(): Promise<void> {
  if (typeof window === "undefined" || sessionRestoreSettled || getAccessToken()) return;
  if (!hasStoredSession() && !legacyRefreshToken()) return;
  await refreshAccessToken();
}

/** Tests only: a new page (no session restore has run yet). */
export function resetSessionRestoreForTests(): void {
  sessionRestoreSettled = false;
  refreshInFlight = null;
}
