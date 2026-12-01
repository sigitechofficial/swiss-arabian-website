import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { safeReturnPath } from "./safeReturnPath";

/** The sign-in, register, verify and password pages: signing in from one of them returns nowhere. */
const AUTH_PAGES = ["/login", "/register", "/verify", "/forgot-password", "/reset-password"] as const;

/**
 * The sign-in address from the page the shopper is on (`here`: its path as the browser shows it,
 * with language/market prefix, query and section). After signing in (or creating an account) the
 * shopper lands back on that page, e.g. the subscription plan they were choosing, or the home page
 * (2026-12-01: signing in from the home page used to open the account dashboard). From an auth
 * page there is no page to go back to: the plain sign-in page (then the account).
 * The one rule for every sign-in link and redirect (header, guard, forbidden page).
 */
export function signInHref(here: string | null | undefined): string {
  const page = safeReturnPath(here, "");
  if (!page) return "/login";
  const path = stripLocalePrefix(page.split(/[?#]/)[0] || "/");
  if (AUTH_PAGES.some((auth) => path === auth || path.startsWith(`${auth}/`))) {
    return "/login";
  }
  return `/login?returnTo=${encodeURIComponent(page)}`;
}
