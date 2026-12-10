import { permanentRedirect, redirect } from "next/navigation";
import { withLocalePrefix } from "./localePath";
import type { LocaleConfig, ShopLocale } from "./locales";
import { sharedAddressMarketCode } from "@/lib/seo/serverMarket";
import { marketPagePath } from "@/lib/site/marketLink";

/**
 * Server-side redirects of a page (a former product or collection handle, a moved store, a page
 * not published in this language) stay in the shopper's market and language (UAE-G936).
 *
 * A market on the brand's shared address lives under its segment (`swissarabian.com/~KWT/...`,
 * src/lib/site/marketLink.ts). The proxy keeps that segment on its own redirects; a page's
 * `redirect()` must do the same, or `/~GLOBAL/ar/our-story` goes to `/our-story`, which is
 * another market's address (or a 404). Every page-level redirect goes through `pageAddress`,
 * never through `withLocalePrefix` alone.
 */

/**
 * The public address of `path` (a bare shop path, `?query` kept) in `locale` for this request:
 * the language prefix, inside the shared address's market segment when the page is served there.
 * A market's own website (no segment) gets the language prefix only.
 */
export async function pageAddress(path: string, locale: ShopLocale, config: LocaleConfig): Promise<string> {
  const queryAt = path.search(/[?#]/);
  const pathname = queryAt >= 0 ? path.slice(0, queryAt) : path;
  const suffix = queryAt >= 0 ? path.slice(queryAt) : "";
  const localized = withLocalePrefix(pathname, locale, config);
  const market = await sharedAddressMarketCode();
  return `${market ? marketPagePath(market, localized) : localized}${suffix}`;
}

/** A permanent (308) redirect to `path` in `locale`, in this request's market. */
export async function permanentPageRedirect(path: string, locale: ShopLocale, config: LocaleConfig): Promise<never> {
  permanentRedirect(await pageAddress(path, locale, config));
}

/** A temporary (307) redirect to `path` in `locale`, in this request's market. */
export async function temporaryPageRedirect(path: string, locale: ShopLocale, config: LocaleConfig): Promise<never> {
  redirect(await pageAddress(path, locale, config));
}
