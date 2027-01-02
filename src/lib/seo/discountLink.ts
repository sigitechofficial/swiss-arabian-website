import { internalLocalePath, localePrefixOf, stripLocalePrefix } from "@/lib/i18n/localePath";
import { redirectLocation } from "./storedRedirects";

/** Holds the code of a discount link until the page that opens has read it (UAE-G1652). */
export const LINK_COUPON_COOKIE = "sa_link_coupon";
export const LINK_COUPON_MAX_AGE = 10 * 60;

const LINK = /^\/discount\/([^/]+)\/?$/i;
const MAX_CODE = 100;

function decoded(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/**
 * Shopify's shared discount link, `/discount/CODE?redirect=/page`, as printed in QR codes and posted by
 * influencers: the code and the page that opens. `redirect` may only name a page of this website; anything
 * else opens the home page, so our name cannot be used to send people elsewhere. The language and every other
 * query value (campaign tags) are kept. Null when the path is no such link.
 */
export function discountLink(page: string, requestUrl: URL): { code: string | null; location: URL } | null {
  const prefix = localePrefixOf(page);
  const match = LINK.exec(prefix ? stripLocalePrefix(page) : page);
  if (!match) return null;

  const typed = decoded(match[1])?.trim() ?? "";
  const code = typed && typed.length <= MAX_CODE && !/\p{Cc}/u.test(typed) ? typed : null;

  const visit = new URL(requestUrl);
  const wanted = visit.searchParams.get("redirect") ?? "";
  visit.searchParams.delete("redirect");
  const location = redirectLocation(ownPage(wanted, requestUrl) ?? "/", visit);
  if (prefix && !localePrefixOf(location.pathname)) location.pathname = internalLocalePath(location.pathname, prefix);
  return { code, location };
}

function ownPage(wanted: string, requestUrl: URL): string | null {
  if (!wanted.startsWith("/")) return null;
  let url: URL;
  try {
    url = new URL(wanted, requestUrl.origin);
  } catch {
    return null;
  }
  // `//other.site`, `/\other.site` and their like are addresses of another website; a path that still starts
  // with two slashes after resolving (`/.//other.site`) would be one in the Location header.
  return url.origin === requestUrl.origin && !url.pathname.startsWith("//") ? `${url.pathname}${url.search}` : null;
}
