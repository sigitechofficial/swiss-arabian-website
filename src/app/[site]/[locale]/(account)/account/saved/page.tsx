import { permanentPageRedirect } from "@/lib/i18n/pageRedirect";
import { routeLocale } from "@/lib/i18n/routeLocale";
import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";

/**
 * Saved Items was the wishlist under a second name and tab (UAE-G917): one saved list, the wishlist.
 * Old links and bookmarks go there.
 */
export default async function AccountSavedPage() {
  await permanentPageRedirect("/account/wishlist", await routeLocale(), await serverLocaleConfig());
}
