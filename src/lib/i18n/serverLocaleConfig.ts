import { cache } from "react";
import { resolveCatalogMarketFor } from "@/lib/seo/serverMarket";
import { DEFAULT_LOCALE, localeConfigFromMarket, type LocaleConfig } from "./locales";

/**
 * A market's website languages (the backend's `siteLanguages`, default first) → its website
 * language config. The order and codes are the backend's (UAE-G458); the website only keeps the
 * languages it has.
 */
export function marketLocaleConfig(siteLanguages: readonly string[] | null | undefined): LocaleConfig {
  return localeConfigFromMarket(siteLanguages);
}

/**
 * The languages of the market this page tree is for (admin: Markets → languages),
 * once per render. No request data is read (the market comes from the address and
 * the `[site]` root param), so pages stay static per address and market.
 */
export const serverLocaleConfig = cache(async (): Promise<LocaleConfig> => {
  const resolved = await resolveCatalogMarketFor(DEFAULT_LOCALE);
  return marketLocaleConfig(resolved.siteLanguages);
});
