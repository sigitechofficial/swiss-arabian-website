import { fillContentData } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ShopLocale } from "@/lib/i18n/locales";
import { pageDesign } from "@/lib/site/pageDesigns";
import type { PageKey } from "@/lib/site/pageDesigns.core";
import { marketTrackingCouriers } from "./courierTracking";
import { linkedD2OnlyPages, withoutLinksTo } from "./d2OnlyLinks";
import { fetchD2Sections, withoutEmptiedParts, type D2Section } from "./sitePageSections";

/**
 * A site page's Design 2 sections when staff chose Design 2 for it (Website → Page designs) and it
 * has a published header; otherwise null and the page shows Design 1, so a page is never drawn
 * empty. The market's values (`{deliveryDays}`, `{returnWindowDays}` …) are filled in its text; a
 * card naming a value the market does not have is left out.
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
  const shown = await withLiveD2OnlyLinks(pageKey, sections, locale, zoneCode);
  return withoutEmptiedParts(fillContentData(shown, tokens));
}

/**
 * Links to a Design 2 only page (Track with courier, Join our team, Become a sales partner) stay only
 * while that page is live here, so they never lead to a 404 or back where the shopper came from.
 */
async function withLiveD2OnlyLinks(pageKey: PageKey, sections: D2Section[], locale: ShopLocale, zoneCode: string) {
  const targets = linkedD2OnlyPages(sections).filter((key) => key !== pageKey);
  if (!targets.length) return sections;
  const states = await Promise.all(targets.map(async (key) => [key, await d2OnlyPageLive(key, locale, zoneCode)] as const));
  const gone = new Set(states.filter(([, live]) => !live).map(([key]) => key));
  return gone.size ? withoutLinksTo(sections, gone) : sections;
}

/**
 * A Design 2 only page is live when Design 2 is chosen and its header is published (read directly,
 * not through loadD2Page, so pages that link to each other never loop); the courier page also
 * needs a courier with a tracking address, or it would only send the shopper back to order tracking.
 */
async function d2OnlyPageLive(key: PageKey, locale: ShopLocale, zoneCode: string): Promise<boolean> {
  if ((await pageDesign(key)) !== 2) return false;
  const sections = await fetchD2Sections({ pageKey: key, zoneCode, languageCode: locale });
  if (!sections.some((section) => section.type === "PAGE_HERO")) return false;
  return key === "track-courier" ? (await marketTrackingCouriers(zoneCode)).length > 0 : true;
}
