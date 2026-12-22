import { fillContentData } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ShopLocale } from "@/lib/i18n/locales";
import { pageDesign } from "@/lib/site/pageDesigns";
import type { PageKey } from "@/lib/site/pageDesigns.core";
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
  return fillContentData(sections, tokens);
}
