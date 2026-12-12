/**
 * Whether the shopper is signed in, known on the first paint (QA, 2026-12-12: a signed-in shopper's
 * header drew "Sign in" until the session was restored after hydration, on every page load).
 *
 * The pages are rendered once for every shopper (ISR), so their HTML cannot say who is signed in, and
 * reading the session cookie on the server would make every page per-shopper. Instead a head script
 * reads the readable companion cookie (`signedIn` in sessionCookies.ts: "1" while the httpOnly
 * refresh cookie exists, nothing secret) before the page paints and marks `<html data-session>`.
 * The header draws both of its account links and CSS shows the one that matches (SessionSwitch,
 * the `signed-in:` / `signed-out:` variants in globals.css). Once the session is restored or refused,
 * AuthSessionProvider keeps the mark in step with the auth store (markSession), so a sign-out, an
 * expired session or another tab's change switches the links without a reload.
 */

export const SESSION_ATTRIBUTE = "data-session";
export const SIGNED_IN = "signed-in";

/** The head script: marks `<html>` when the companion cookie says a session can be restored. */
export function sessionHintScript(signedInCookie: string): string {
  const name = JSON.stringify(`${signedInCookie}=`);
  return `(function(){try{var n=${name},c=document.cookie.split(";");for(var i=0;i<c.length;i++){if(c[i].trim()===n+"1"){document.documentElement.setAttribute(${JSON.stringify(SESSION_ATTRIBUTE)},${JSON.stringify(SIGNED_IN)});return;}}}catch(e){}})();`;
}

/** Keeps the mark in step with the restored (or refused) session. */
export function markSession(signedIn: boolean): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (signedIn) root.setAttribute(SESSION_ATTRIBUTE, SIGNED_IN);
  else root.removeAttribute(SESSION_ATTRIBUTE);
}
