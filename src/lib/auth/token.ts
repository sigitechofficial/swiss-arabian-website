import { storefrontStorageKey } from "@/lib/storefront/brand";
import { readCookie, sessionCookieNamesForHost } from "./sessionCookies";

/**
 * The shopper's session in the browser (DECISIONS #11, UAE-G369).
 *
 * - The access token lives in this module's memory only: never in localStorage,
 *   sessionStorage or a readable cookie. A new page load gets one from the website's
 *   refresh route (src/lib/api/apiClient.ts `refreshAccessToken`).
 * - The refresh token is in an httpOnly cookie the website's server sets and reads
 *   (src/lib/auth/server/storefrontAuthForward.ts); no script can see it. A readable
 *   companion cookie says only that it exists (`hasStoredSession`).
 * - Tabs of the same address tell each other about sign-in, sign-out and new access
 *   tokens over a BroadcastChannel (`subscribeSession`), replacing the `storage` events
 *   the old localStorage tokens gave.
 */

/** The keys an older version of the website kept the tokens under (moved once, then deleted). */
const LEGACY_ACCESS_TOKEN_KEY = "sa_store_access_token";
const LEGACY_REFRESH_TOKEN_KEY = "sa_store_refresh_token";

const CHANNEL_NAME = "sa-storefront-session";

export type SessionEvent =
  | { type: "signed-in"; accessToken: string }
  | { type: "token"; accessToken: string }
  | { type: "signed-out" };

let accessToken: string | null = null;
/** Bumped on every change of the access token (this tab's or another tab's). */
let generation = 0;
const listeners = new Set<(event: SessionEvent) => void>();
let channel: BroadcastChannel | null | undefined;

const isBrowser = () => typeof window !== "undefined";

function sessionChannel(): BroadcastChannel | null {
  if (channel !== undefined) return channel;
  if (!isBrowser() || typeof BroadcastChannel === "undefined") {
    channel = null;
    return channel;
  }
  channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (message: MessageEvent<SessionEvent>) => receive(message.data);
  return channel;
}

/** Another tab's news: the same change here, without telling the others again. */
function receive(event: SessionEvent | null | undefined): void {
  if (!event || typeof event !== "object") return;
  if (event.type === "signed-out") {
    accessToken = null;
  } else if ((event.type === "signed-in" || event.type === "token") && typeof event.accessToken === "string") {
    // A refreshed token is for a tab of the same session, not one that is signed out.
    if (event.type === "token" && !hasStoredSession()) return;
    accessToken = event.accessToken;
  } else {
    return;
  }
  generation += 1;
  for (const listener of listeners) listener(event);
}

function announce(event: SessionEvent): void {
  try {
    sessionChannel()?.postMessage(event);
  } catch {
    // A closed channel (the page is unloading): the other tabs catch up on their next refresh.
  }
}

export function getAccessToken(): string | null {
  // Opened here so this tab hears the others from its first call on.
  sessionChannel();
  return accessToken;
}

/** Changes whenever the access token does; lets a refresh see that another tab already did one. */
export function accessTokenGeneration(): number {
  return generation;
}

/** A new sign-in in this tab (sign-in, sign-up, a code, Google/Apple). */
export function setSignedIn(token: string): void {
  accessToken = token;
  generation += 1;
  announce({ type: "signed-in", accessToken: token });
}

/** A refreshed access token for the same session (shared with the other tabs). */
export function setAccessToken(token: string): void {
  accessToken = token;
  generation += 1;
  announce({ type: "token", accessToken: token });
}

/**
 * Signed out or the session ended: forgotten here and in the other tabs. The
 * companion cookie goes too, so a sign-out whose server call never arrived still
 * leaves a signed-out browser (the httpOnly cookie is then never used again, and
 * the next sign-in replaces it).
 */
export function clearTokens(): void {
  accessToken = null;
  generation += 1;
  removeLegacyTokens();
  forgetSignedInCookie();
  announce({ type: "signed-out" });
}

function forgetSignedInCookie(): void {
  if (!isBrowser()) return;
  const names = sessionCookieNamesForHost(window.location.host);
  if (readCookie(document.cookie, names.signedIn) === null) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${names.signedIn}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
}

/**
 * Whether this browser holds a session for this address (confirmed or not): an
 * access token in memory, or the companion of the httpOnly refresh cookie.
 */
export function hasStoredSession(): boolean {
  if (accessToken) return true;
  if (!isBrowser()) return false;
  const names = sessionCookieNamesForHost(window.location.host);
  return readCookie(document.cookie, names.signedIn) === "1";
}

/** Listens to sign-in, sign-out and new tokens from the other tabs. Returns the unsubscribe. */
export function subscribeSession(listener: (event: SessionEvent) => void): () => void {
  sessionChannel();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The refresh token an older version of the website kept in localStorage, if any,
 * to be exchanged once for the cookie (then `removeLegacyTokens`). The old access
 * token is deleted at once: nothing reads it any more.
 */
export function legacyRefreshToken(): string | null {
  if (!isBrowser()) return null;
  try {
    localStorage.removeItem(storefrontStorageKey(LEGACY_ACCESS_TOKEN_KEY));
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
    return (
      localStorage.getItem(storefrontStorageKey(LEGACY_REFRESH_TOKEN_KEY)) ??
      localStorage.getItem(LEGACY_REFRESH_TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

/** Deletes the old localStorage tokens (after the one exchange, or on sign-out). */
export function removeLegacyTokens(): void {
  if (!isBrowser()) return;
  try {
    for (const key of [LEGACY_ACCESS_TOKEN_KEY, LEGACY_REFRESH_TOKEN_KEY]) {
      localStorage.removeItem(storefrontStorageKey(key));
      localStorage.removeItem(key);
    }
  } catch {
    // Storage blocked: there is nothing in it either.
  }
}

/** Tests only: a fresh module state. */
export function resetSessionForTests(): void {
  accessToken = null;
  generation = 0;
  listeners.clear();
  channel?.close();
  channel = undefined;
}
