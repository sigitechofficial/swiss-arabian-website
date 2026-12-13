import { serverLocaleConfig } from "@/lib/i18n/serverLocaleConfig";
import { cache } from "react";
import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/seo/catalogPage";
import { sitePageServedLanguages } from "@/lib/seo/servedLanguages";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import type { ShopLocale } from "@/lib/i18n/locales";
import { applySeoOverrides, loadPublishedPageSeo } from "@/lib/seo/pageSeo";
import { withLocalePrefix } from "@/lib/i18n/localePath";
import { isPublishedIn, showInDefaultLanguage } from "@/lib/i18n/defaultLanguageSwitch";
import {
  fetchSitePages,
  type SitePage,
  type SitePageListItem,
} from "./api/sitePages.service";
import { fetchFilledSitePage } from "./api/sitePageContent";

type Picker = (pages: readonly SitePageListItem[]) => SitePageListItem | null;

/**
 * A fixed site address (/faq, /our-story, /stores) shows the market's own page
 * from Pages & policies when one is published; null otherwise (the address
 * then shows its built-in fallback). A page not published in the language being
 * viewed is shown in the market's default language, at that language's address.
 */
export const loadMarketFixedPage = cache(
  async (
    /** The fixed address: "/faq", "/our-story", "/store-locator". */
    path: string,
    pick: Picker,
  ): Promise<{ locale: ShopLocale; page: SitePage | null }> => {
    const { locale, zoneCode } = await resolveRequestCatalogMarket();
    if (!zoneCode) return { locale, page: null };
    const pages = await fetchSitePages(zoneCode).catch(() => []);
    const chosen = pick(pages);
    const page = chosen
      ? await fetchFilledSitePage("PAGE", chosen.handle, locale, zoneCode).catch(
          () => null,
        )
      : null;
    if (page && !isPublishedIn(page.locale, locale)) {
      await showInDefaultLanguage(path, locale, await serverLocaleConfig());
    }
    return { locale, page };
  },
);

/** Head tags for a fixed address showing a market page; SEO Management can override. */
export async function marketFixedPageMetadata(
  path: string,
  locale: ShopLocale,
  page: SitePage,
): Promise<Metadata> {
  const { seo } = await loadPublishedPageSeo(path);
  const localeConfig = await serverLocaleConfig();
  return applySeoOverrides(
    await catalogMetadata({
      locale,
      path: withLocalePrefix(path, locale, localeConfig),
      title: seo?.title || page.seoTitle || page.title,
      description: seo?.description || page.seoDescription || undefined,
      // hreflang names only the languages the market page is published in (UAE-G179).
      servedLanguages: sitePageServedLanguages(path),
    }),
    seo,
  );
}
