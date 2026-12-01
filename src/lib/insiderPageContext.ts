import { baseLanguage, intlLocale, normalizeLocale } from "@/lib/i18n/locales";

/**
 * What Insider is told about the page a shopper is on: the language of the page and the market's
 * currency. Both are known on the server (the page's locale; the market from the switchboard and
 * catalogue), written once into the page by the root layout, and read by the boot script and by
 * `@/lib/insider`. Nothing here is guessed: a value the server does not know is left out, and
 * Insider then keeps what it had, instead of being told a wrong market (for example AED in Kuwait)
 * or a wrong language (every Arabic shopper as English).
 */
export interface InsiderPageContext {
  /** Insider's language code, `language_REGION` (for example `ar_AE`, `en_KW`), or the bare language; empty when unknown. */
  language: string;
  /** ISO 4217 code of the market's prices, or null when the page has no market. */
  currency: string | null;
}

declare global {
  interface Window {
    /** Written by the root layout's Insider head script. */
    __SA_INSIDER_CONTEXT__?: InsiderPageContext;
  }
}

/**
 * Insider's language code for a page: the page's language with the market's country (`ar` in the UAE
 * market → `ar_AE`); without a market country, the locale's own region (`en-us` → `en_US`), else the
 * region the language is formatted with (`en` → `en_GB`), else the bare language (`ar`).
 */
export function insiderLanguageCode(locale: string, countryCode?: string | null): string {
  const language = baseLanguage(locale);
  const country = countryCode?.trim().toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) return `${language}_${country}`;
  const region = (normalizeLocale(locale).split("-")[1] || intlLocale(locale).split("-")[1] || "").toUpperCase();
  return /^[A-Z]{2}$/.test(region) ? `${language}_${region}` : language;
}

export function insiderPageContext(input: {
  locale: string;
  countryCode?: string | null;
  currency?: string | null;
}): InsiderPageContext {
  const currency = input.currency?.trim().toUpperCase();
  const language = insiderLanguageCode(input.locale, input.countryCode);
  return {
    // Only a well-formed code is written into the page.
    language: /^[a-z]{2,8}(_[A-Z]{2})?$/.test(language) ? language : "",
    currency: currency && /^[A-Z]{3}$/.test(currency) ? currency : null,
  };
}

/** The page's context as the layout wrote it (browser only; null before it is written). */
export function readInsiderPageContext(): InsiderPageContext | null {
  if (typeof window === "undefined") return null;
  const context = window.__SA_INSIDER_CONTEXT__;
  return context && typeof context.language === "string" ? context : null;
}
