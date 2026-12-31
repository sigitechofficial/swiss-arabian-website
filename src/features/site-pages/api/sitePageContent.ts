import { cache } from "react";
import { fillContentHtml, fillContentText, type ContentTokenValues } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ShopLocale } from "@/lib/i18n/locales";
import { fetchSitePage, type SitePage, type SitePageKind } from "./sitePages.service";

/**
 * Server only (reads the market list through `serverContentTokens`). `sitePages.service` stays free
 * of it because client hooks (policy links) import that module too.
 */

/**
 * The page's text with `{deliveryDays}` / `{freeDeliveryThreshold}` filled from its market (B13-4).
 * A sentence naming a value the market lacks is left out (`contentTokens.ts`).
 */
export function withContentTokens<P extends Pick<SitePage, "title" | "bodyHtml"> & Partial<Pick<SitePage, "seoTitle" | "seoDescription">>>(page: P, values: ContentTokenValues): P {
  const text = (value: string | null | undefined) => (value ? fillContentText(value, values) : value);
  return {
    ...page,
    title: fillContentText(page.title, values),
    bodyHtml: fillContentHtml(page.bodyHtml ?? "", values),
    seoTitle: text(page.seoTitle),
    seoDescription: text(page.seoDescription),
  };
}

/** `fetchSitePage` with its tokens filled: every page, policy, FAQ and contact details a shopper reads. */
export const fetchFilledSitePage = cache(
  async (kind: SitePageKind, handle: string, locale: string, zoneCode: string) => {
    const page = await fetchSitePage(kind, handle, locale, zoneCode);
    return page ? withContentTokens(page, await serverContentTokenValues(locale as ShopLocale, zoneCode)) : page;
  },
);
