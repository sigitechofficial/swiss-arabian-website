import { cache } from "react";
import { getTranslator } from "@/lib/i18n/messages";
import type { ShopLocale } from "@/lib/i18n/locales";
import { loadServerMarkets } from "@/lib/seo/serverMarket";
import { fillContentData, namesToken, type ContentTokenValues } from "./contentTokens";
import { contentTokenValues } from "./contentTokenValues";

/**
 * The content token values for a server-rendered page (site pages, FAQ, homepage sections, SEO
 * texts): the page's market from the storefront market list (one request per render), in the
 * page's language. Unknown market: no values, so a sentence naming a token is left out rather than
 * showing "{deliveryDays}".
 */
export const serverContentTokenValues = cache(
  async (locale: ShopLocale, zoneCode: string | null | undefined): Promise<ContentTokenValues> => {
    const list = await loadServerMarkets();
    const zone = zoneCode?.trim() ?? "";
    const market = (zone ? list?.markets.find((m) => m.zoneCode === zone) : null) ?? null;
    return contentTokenValues(market?.delivery ?? null, locale, await getTranslator(locale), market?.returnWindows);
  },
);

/**
 * Text from the backend with its tokens filled for the market and language: products, collections,
 * categories, articles, stores and search titles. A sentence naming a value the market lacks is
 * left out.
 */
export async function fillServerTokens<T>(data: T, locale: string, zoneCode: string | null | undefined): Promise<T> {
  if (!namesToken(data)) return data;
  return fillContentData(data, await serverContentTokenValues((locale || "en") as ShopLocale, zoneCode));
}
