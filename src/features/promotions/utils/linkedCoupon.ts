import { LINK_COUPON_COOKIE } from "@/lib/seo/discountLink";

const KEY = "sa-link-coupon";

/** The code of the discount link that opened this page, if one did: once, the cookie is gone afterwards. */
function takeFromCookie(): string | null {
  const row = document.cookie.split("; ").find((part) => part.startsWith(`${LINK_COUPON_COOKIE}=`));
  if (!row) return null;
  document.cookie = `${LINK_COUPON_COOKIE}=; path=/; max-age=0`;
  try {
    return decodeURIComponent(row.slice(LINK_COUPON_COOKIE.length + 1)).trim() || null;
  } catch {
    return null;
  }
}

/** The code waiting in this tab, and whether the link was followed just now. */
export function readLinkedCoupon(): { code: string; isNew: boolean } | null {
  const arrived = takeFromCookie();
  if (arrived) {
    sessionStorage.setItem(KEY, arrived);
    return { code: arrived, isNew: true };
  }
  const waiting = sessionStorage.getItem(KEY);
  return waiting ? { code: waiting, isNew: false } : null;
}

export function forgetLinkedCoupon() {
  sessionStorage.removeItem(KEY);
}
