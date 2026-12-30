import { cache } from "react";
import { fillServerTokens } from "@/features/cms/utils/serverContentTokens";
import { resolveRequestCatalogMarket } from "@/lib/seo/requestMarket";
import { fetchStore, fetchStoreArea, fetchStoreLocator } from "../api/storesApi";

/**
 * Store locator data for the request's market and language (market cookie,
 * like the Journal and site pages). Cached per request so metadata and the
 * page share one API call.
 */
const market = cache(async () => {
  const { zoneCode, contentLanguage, locale } = await resolveRequestCatalogMarket();
  return { zoneCode, languageCode: contentLanguage || locale, locale };
});

/** The texts of a store with `{deliveryDays}` and the others filled (ST-56). */
const filled = <T,>(m: { locale: string; zoneCode: string }, data: T) => fillServerTokens(data, m.locale, m.zoneCode);

export const loadStoreLocator = cache(async () => {
  const m = await market();
  return { locale: m.locale, data: await filled(m, await fetchStoreLocator(m)) };
});

export const loadStoreArea = cache(async (slug: string) => {
  const m = await market();
  return { locale: m.locale, data: await filled(m, await fetchStoreArea({ ...m, slug })) };
});

export const loadStore = cache(async (slug: string) => {
  const m = await market();
  return { locale: m.locale, store: await filled(m, await fetchStore({ ...m, slug })) };
});
