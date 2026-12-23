import { fillContentData } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ShopLocale } from "@/lib/i18n/locales";
import { pageDesign } from "@/lib/site/pageDesigns";
import type { PageKey } from "@/lib/site/pageDesigns.core";
import { linksToCourierPage, marketTrackingCouriers, withoutCourierLinks } from "./courierTracking";
import { fetchD2Sections, type D2Section } from "./sitePageSections";

/**
 * A site page's Design 2 sections when staff chose Design 2 for it (Website → Page designs) and it
 * has a published header; otherwise null and the page shows Design 1, so a page is never drawn
 * empty. The market's values (`{deliveryDays}`, `{returnWindowDays}` …) are filled in its text.
 */
export async function loadD2Page(
  pageKey: PageKey,
  locale: ShopLocale,
  zoneCode: string | null | undefined,
  /** False for a page whose header comes from elsewhere (the Journal: Website → Blog → Journal page). */
  requireHero = true,
): Promise<D2Section[] | null> {
  if (!zoneCode || (await pageDesign(pageKey)) !== 2) return null;
  const [sections, tokens] = await Promise.all([
    fetchD2Sections({ pageKey, zoneCode, languageCode: locale }),
    serverContentTokenValues(locale, zoneCode),
  ]);
  if (requireHero && !sections.some((section) => section.type === "PAGE_HERO")) return null;
  const shown = (await courierPageHelps(pageKey, sections, locale, zoneCode)) ? sections : withoutCourierLinks(sections);
  return fillContentData(shown, tokens);
}

/**
 * A link to "Track with courier" stays only where that page can help: published in Design 2 and
 * the market has a courier with a tracking address. Otherwise it would lead back to order tracking.
 */
async function courierPageHelps(pageKey: PageKey, sections: readonly D2Section[], locale: ShopLocale, zoneCode: string) {
  if (pageKey === "track-courier" || !linksToCourierPage(sections)) return true;
  const [page, couriers] = await Promise.all([loadD2Page("track-courier", locale, zoneCode), marketTrackingCouriers(zoneCode)]);
  return page !== null && couriers.length > 0;
}
