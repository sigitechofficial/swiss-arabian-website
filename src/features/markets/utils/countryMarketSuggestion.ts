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
 * A market's name as the shopper reads it (owner 2026-12-12: "localise names"). The names typed
 * in admin are English ("UAE", "Kuwait"): English pages keep them. In another language a market of
 * one country takes that country's name in the language ("الكويت"), as the country prompt does; a
 * market of several countries (Global) or an unknown country keeps the admin name.
 */
export function marketDisplayName(input: {
  adminName: string;
  countryCode: string | null | undefined;
  locale: string;
}): string {
  const language = input.locale.trim().toLowerCase().split(/[-_]/)[0];
  if (!language || language === "en") return input.adminName;
  return countryDisplayName(input.countryCode ?? undefined, input.locale) ?? input.adminName;
}
