import { apiPost } from "@/lib/api/apiClient";
import { endSession } from "@/lib/auth/endSession";
import { getAccessToken } from "@/lib/auth/token";

/**
 * Clear the local session first so Logout never waits on a dead /me or refresh.
 * Then the website's server revokes the session (with the captured access token, or
 * a fresh one from the session cookie when the page has none) and clears the cookie,
 * so it is always called (UAE-G369). A 401 here must not refresh: `skipAuth`.
 */
async function revokeOnServer(
  path: "/storefront/auth/logout" | "/storefront/auth/logout-all",
): Promise<void> {
  const accessToken = getAccessToken();
  endSession({ signedOut: true });
  try {
    await apiPost(path, {}, {
      skipAuth: true,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    });
  } catch {
    // Already signed out locally.
  }
}

export async function performLogout(): Promise<void> {
  await revokeOnServer("/storefront/auth/logout");
}

export async function performLogoutAll(): Promise<void> {
  await revokeOnServer("/storefront/auth/logout-all");
}
