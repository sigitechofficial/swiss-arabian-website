import {
  localeDisplayName,
  matchLocale,
  type LocaleConfig,
  type ShopLocale,
} from "@/lib/i18n/locales";
import type { StorefrontMarket } from "../types/market";

export type LanguageOption = { id: ShopLocale; label: string; lang: ShopLocale };

function option(code: ShopLocale, displayName?: string | null): LanguageOption {
  const native = localeDisplayName(code);
  // The language's own name ("العربية"); the market's name only when the browser has none.
  const label = native !== code.toUpperCase() ? native : displayName?.trim() || native;
  return { id: code, label, lang: code };
}

/** The page market's languages (the picker before the market list is read). */
export function configuredLanguageOptions(config: LocaleConfig): LanguageOption[] {
  return config.locales.map((code) => option(code));
}

/**
 * The language picker for a market: the market's languages (admin: Markets →
 * languages) that the website can show, its default first. The page's own language
 * is always listed; with no usable market languages, the page market's languages.
 */
export function marketLanguageOptions(
  market: Pick<StorefrontMarket, "siteLanguages" | "languages"> | null | undefined,
  current: ShopLocale | null | undefined,
  config: LocaleConfig,
): LanguageOption[] {
  const out: LanguageOption[] = [];
  // The backend's one ordered list (UAE-G458); the market's rows only lend a display name.
  for (const raw of market?.siteLanguages ?? []) {
    const code = matchLocale(raw);
    if (!code || out.some((entry) => entry.id === code)) continue;
    const named = market?.languages.find((language) => matchLocale(language.languageCode || language.locale) === code);
    out.push(option(code, named?.displayName));
  }
  if (!out.length) return configuredLanguageOptions(config);
  if (current && !out.some((entry) => entry.id === current)) out.push(option(current));
  return out;
}
