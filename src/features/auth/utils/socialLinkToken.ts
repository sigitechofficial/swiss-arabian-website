/**
 * A Google / Apple sign-in whose email the provider did not verify goes on to our code page. The server
 * gives this browser a token to send back with the code, so that account is connected too. It waits in
 * this tab's session storage with the email it is for, and never appears in the address.
 */
const KEY = "sa_social_link";

export function storeSocialLinkToken(email: string, token: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ email, token }));
  } catch {
    // Storage blocked: the code still signs in; only the account is not connected.
  }
}

/** The token for this email, or null. */
export function readSocialLinkToken(email: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { email?: unknown; token?: unknown } | null;
    return saved?.email === email && typeof saved.token === "string" ? saved.token : null;
  } catch {
    return null;
  }
}

export function clearSocialLinkToken(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
