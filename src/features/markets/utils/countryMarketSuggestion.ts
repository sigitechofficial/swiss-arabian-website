import { destinationCountries } from "./destinationCountries";

/**
 * Whether to suggest the market of the shopper's current country: only when it
 * is one of the markets the picker offers, differs from the market in use, and
 * the shopper has not already said no to it. Never on checkout (switching there
 * changes the bag's prices mid-payment).
 */
export function countryMarketSuggestion(input: {
  countryMarket: string | null;
  currentMarket: string | null;
  offered: readonly string[];
  declined: string | null;
  pathname: string;
}): string | null {
  const { countryMarket, currentMarket, offered, declined, pathname } = input;
  if (!countryMarket || !currentMarket) return null;
  if (countryMarket === currentMarket || countryMarket === declined) return null;
  if (!offered.includes(countryMarket)) return null;
  if (/(?:^|\/)checkout(?:\/|$)/.test(pathname)) return null;
  return countryMarket;
}

/** The country's name in the page's language ("SA" -> "Saudi Arabia" / "السعودية"). */
export function countryDisplayName(countryCode: string | undefined, locale: string): string | null {
  if (!countryCode) return null;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(countryCode.toUpperCase()) ?? null;
  } catch {
    return null;
  }
}

/**
 * A market's name as the shopper reads it (owner 2026-12-12: "localise names"; UAE-G1562). English pages show the
 * name typed in admin ("UAE"). In another language: the name typed for it (exact, then its base language), else the
 * usual name of the country the market is named after ("الكويت"), else the English name ("Global"). Which country
 * that is comes from the backend; one that does not say it yet leaves it to the delivery countries, as before.
 */
export function marketDisplayName(
  market: {
    name: string;
    countryCode?: string | null;
    nameTranslations?: Record<string, string> | null;
    nameCountryCode?: string | null;
    delivery?: { countryCodes?: string[] | null } | null;
  },
  locale: string,
): string {
  const want = locale.trim().toLowerCase().replace(/_/g, "-");
  const language = want.split("-")[0];
  if (!language || language === "en") return market.name;
  const typed = market.nameTranslations?.[want]?.trim() || market.nameTranslations?.[language]?.trim();
  if (typed) return typed;
  const country =
    market.nameCountryCode !== undefined
      ? market.nameCountryCode
      : market.countryCode && destinationCountries(market.delivery?.countryCodes, market.countryCode)
        ? null
        : market.countryCode;
  return countryDisplayName(country ?? undefined, locale) ?? market.name;
}
