import { unstable_cache } from "next/cache";
import { env } from "@/lib/config/env";
import { backendGateHeaders } from "@/lib/site/edge";
import { isPublishedIn } from "@/lib/i18n/defaultLanguageSwitch";
import type { LocaleConfig, ShopLocale } from "@/lib/i18n/locales";
import { fetchPublishedHome, isHomePublished, unwrapHome } from "@/features/cms/api/cmsContent.service";
import { fetchSitePages, type SitePageListItem } from "@/features/site-pages/api/sitePages.service";
import { fixedPathForPage } from "@/features/site-pages/utils/pickMarketPage";

/**
 * Which of a market's languages actually serve a page. A page the admin publishes per language
 * (the homepage, text pages, the FAQ / story / stores pages) that is not published in a language
 * sends that language's address to the default language (`showInDefaultLanguage`). hreflang and
 * the sitemap must not name such an address: search engines would index the Arabic homepage as
 * a redirect to the English one (UAE-G179). The default language always serves the page.
 */

/** A market website whose page languages are checked: the page's own (host null) or another. */
export type ServedLanguagesSite = {
  zoneCode: string;
  /** Another market's address (its host decides the market); null for the page's own website. */
  host: string | null;
  /** The market's website languages, default first. */
  languages: readonly ShopLocale[];
  /** The code the market publishes content under for a website language ("ar" → "ar-ae"). */
  contentLanguage: (locale: ShopLocale) => string;
};

/** The languages of `site` serving the page; null when every language serves it. */
export type ServedLanguagesFor = (site: ServedLanguagesSite) => Promise<readonly ShopLocale[] | null>;

const SERVED_REVALIDATE_SECONDS = 300;

/** The market's languages narrowed to those serving the page (the default always stays). */
export function servedLocaleConfig(config: LocaleConfig, served: readonly ShopLocale[] | null | undefined): LocaleConfig {
  if (!served) return config;
  return {
    ...config,
    locales: config.locales.filter((code) => code === config.defaultLocale || served.includes(code)),
  };
}

/** `languages` (default first) kept where `serves` says so; the default is kept always. */
function keep(languages: readonly ShopLocale[], serves: readonly boolean[]): ShopLocale[] {
  return languages.filter((_, index) => index === 0 || serves[index]);
}

async function readJson(host: string, path: string): Promise<unknown> {
  const res = await fetch(`${env.apiBaseUrl}${path}`, { headers: { "x-storefront-host": host, ...backendGateHeaders() } });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res.json();
}

/** Whether another market's homepage is published in a content language (cached across requests). */
const homePublishedOn = unstable_cache(
  async (host: string, zoneCode: string, languageCode: string): Promise<boolean> => {
    const params = new URLSearchParams({ zoneCode, languageCode });
    return isHomePublished(unwrapHome(await readJson(host, `/storefront/content/pages/home?${params}`)));
  },
  ["market-home-published"],
  { revalidate: SERVED_REVALIDATE_SECONDS },
);

/** Another market's text pages (cached across requests). */
const sitePagesOn = unstable_cache(
  async (host: string, zoneCode: string): Promise<SitePageListItem[]> => {
    const json = (await readJson(host, `/storefront/website/pages?zoneCode=${encodeURIComponent(zoneCode)}`)) as {
      items?: SitePageListItem[];
      data?: { items?: SitePageListItem[] };
    };
    return json.items ?? json.data?.items ?? [];
  },
  ["market-site-pages"],
  { revalidate: SERVED_REVALIDATE_SECONDS },
);

/** The homepage: the languages with a published homepage. A failed read is not "unpublished". */
export const homeServedLanguages: ServedLanguagesFor = async (site) => {
  const serves = await Promise.all(
    site.languages.map(async (code, index) => {
      if (index === 0) return true;
      const languageCode = site.contentLanguage(code);
      try {
        return site.host
          ? await homePublishedOn(site.host, site.zoneCode, languageCode)
          : isHomePublished(await fetchPublishedHome({ zoneCode: site.zoneCode, languageCode }));
      } catch {
        return true;
      }
    }),
  );
  return keep(site.languages, serves);
};

/** The public address of a page in a market's list (its fixed address for the FAQ / story / stores page). */
function addressOf(pages: readonly SitePageListItem[], page: SitePageListItem): string {
  return (page.kind === "PAGE" ? fixedPathForPage(pages, page.handle) : null) ?? page.path;
}

/** The languages a page is published in, from a market's page list; null when the list has no such page. */
export function pageLanguagesFromList(
  pages: readonly SitePageListItem[],
  path: string,
  languages: readonly ShopLocale[],
): ShopLocale[] | null {
  const page = pages.find((item) => addressOf(pages, item) === path);
  if (!page) return null;
  return keep(
    languages,
    languages.map((code) => page.locales.some((published) => isPublishedIn(published, code))),
  );
}

/**
 * A text page or fixed page at `path`: the languages its market page is published in. A fixed
 * address with no market page shows its built-in page in every language (null).
 */
export function sitePageServedLanguages(path: string): ServedLanguagesFor {
  return async (site) => {
    try {
      const pages = site.host ? await sitePagesOn(site.host, site.zoneCode) : await fetchSitePages(site.zoneCode);
      return pageLanguagesFromList(pages, path, site.languages);
    } catch {
      return null;
    }
  };
}
