/**
 * The shop's languages: the one place that knows which locales exist and how
 * each one is written (direction, `Intl` tag, name). Everything else asks here
 * (`isRtl`, `dir`, `intlLocale`, …) instead of comparing with a language code.
 *
 * Two lists:
 * - `LOCALES`: the languages this website can show (a message file per language in
 *   `src/messages/{locale}.json`). Addresses are read against it (`/ar/…`).
 * - Per market (`LocaleConfig`): the market's languages from the admin (Markets →
 *   languages, served by `GET /storefront/site` and the market list), limited to
 *   `LOCALES`, its default language first. That decides which languages a market
 *   website serves, which one has no URL prefix, the language picker, hreflang and
 *   the sitemap. Adding a language to a market needs no rebuild.
 *
 * When a market's languages cannot be read (backend not reachable), its last known list is
 * served (`resolveCatalogMarketFor`), and without one the default language alone: a language
 * that is switched off is never offered by an outage. There is no build setting for languages.
 */

/** A configured shop locale, e.g. "en" or "ar" (lowercase, as in the URL). */
export type ShopLocale = string;

/**
 * Scripts written right to left (Unicode script codes). Only a fallback for runtimes without
 * `Intl.Locale#getTextInfo`: a language's direction normally comes from the locale data itself (CLDR).
 */
const RTL_SCRIPTS = new Set(["Arab", "Hebr", "Thaa", "Syrc", "Nkoo", "Adlm", "Rohg", "Mand", "Samr", "Mend"]);

/**
 * `Intl` tags where the bare language is not the house style
 * (English dates read "13 November 2026", not "November 13, 2026").
 */
const INTL_OVERRIDES: Record<string, string> = { en: "en-GB" };

export function normalizeLocale(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/_/g, "-");
}

/**
 * Languages this brand's website has message files for, the reference language first. Read from the
 * files at build time (`messageLocaleFiles.ts`, passed in by next.config.ts / vitest.config.ts): a new
 * language is its message files, never a code change. A market language outside this list is not served.
 */
export const MESSAGE_LOCALES: readonly ShopLocale[] = (process.env.STOREFRONT_MESSAGE_LOCALES ?? "")
  .split(",")
  .map((code) => code.trim())
  .filter(Boolean);

if (!MESSAGE_LOCALES.length) {
  throw new Error("STOREFRONT_MESSAGE_LOCALES is not set: build through next.config.ts (or vitest.config.ts)");
}

/** Every language the website can show (addresses are read against it). */
export const LOCALES: readonly ShopLocale[] = MESSAGE_LOCALES;

/**
 * The fallback language: used where no market is known (route handlers outside a
 * page tree, a message file that is missing). Pages use their market's default.
 */
export const DEFAULT_LOCALE: ShopLocale = MESSAGE_LOCALES[0]!;

/** The languages one market website serves, its default (unprefixed) language first. */
export type LocaleConfig = {
  locales: readonly ShopLocale[];
  defaultLocale: ShopLocale;
};

/**
 * Used when nothing is known about the market's languages (backend not reachable and no
 * earlier answer), or the market has none of the website's: the default language alone.
 * Addresses in another language are still read (`localePrefixOf` knows them all).
 */
export function fallbackLocaleConfig(): LocaleConfig {
  return {
    locales: [DEFAULT_LOCALE],
    defaultLocale: DEFAULT_LOCALE,
  };
}

/**
 * A market's languages (codes as the backend lists them, default first: "en",
 * "ar-AE", "fr-CA") → the website languages it serves. Matched by base language
 * against `LOCALES`; the market's default stays first and has no URL prefix.
 * None usable → `fallbackLocaleConfig()`.
 */
export function localeConfigFromMarket(
  languages: ReadonlyArray<string | null | undefined> | null | undefined,
): LocaleConfig {
  const locales: ShopLocale[] = [];
  for (const raw of languages ?? []) {
    const code = matchLocale(raw);
    if (code && !locales.includes(code)) locales.push(code);
  }
  if (!locales.length) return fallbackLocaleConfig();
  return { locales, defaultLocale: locales[0]! };
}

/** Whether a market website serves the language. */
export function servesLocale(config: LocaleConfig, locale: string | null | undefined): boolean {
  return typeof locale === "string" && config.locales.includes(locale);
}

/** A language the market serves for a code from anywhere ("ar-SA", "AR"); null when none. */
export function matchServedLocale(
  config: LocaleConfig,
  value: string | null | undefined,
): ShopLocale | null {
  const code = matchLocale(value);
  return code && config.locales.includes(code) ? code : null;
}

export function isLocale(value: string | null | undefined): value is ShopLocale {
  return typeof value === "string" && LOCALES.includes(value);
}

/** A configured locale, else the default. */
export function toLocale(value: string | null | undefined): ShopLocale {
  const code = normalizeLocale(value);
  return isLocale(code) ? code : DEFAULT_LOCALE;
}

/**
 * The configured locale for a language code from anywhere (an API's "ar-SA",
 * a `languageCode=AR` query), matched by base language; null when none.
 */
export function matchLocale(value: string | null | undefined): ShopLocale | null {
  const code = normalizeLocale(value);
  if (!code) return null;
  if (isLocale(code)) return code;
  const base = baseLanguage(code);
  return LOCALES.find((locale) => baseLanguage(locale) === base) ?? null;
}

/** "ar-SA" → "ar". */
export function baseLanguage(locale: string | null | undefined): string {
  return normalizeLocale(locale).split("-")[0] ?? "";
}

export function sameLanguage(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = baseLanguage(a);
  return Boolean(left) && left === baseLanguage(b);
}

type TextInfoLocale = Intl.Locale & {
  getTextInfo?: () => { direction?: string };
  textInfo?: { direction?: string };
};

function intlLocaleOf(locale: string | null | undefined): TextInfoLocale | null {
  const code = normalizeLocale(locale);
  if (!code) return null;
  try {
    return new Intl.Locale(code) as TextInfoLocale;
  } catch {
    return null;
  }
}

/** The language's script from the locale data ("ar" → "Arab", "sr-Latn" → "Latn"); null when unknown. */
export function localeScript(locale: string | null | undefined): string | null {
  const intl = intlLocaleOf(locale);
  if (!intl) return null;
  try {
    return intl.maximize().script ?? null;
  } catch {
    return null;
  }
}

/** Writing direction from the locale data (CLDR text info), else from its script. */
export function dir(locale: string | null | undefined): "rtl" | "ltr" {
  const intl = intlLocaleOf(locale);
  if (!intl) return "ltr";
  try {
    const info = typeof intl.getTextInfo === "function" ? intl.getTextInfo() : intl.textInfo;
    if (info?.direction === "rtl" || info?.direction === "ltr") return info.direction;
  } catch {
    // Older runtime: fall back to the script.
  }
  const script = localeScript(locale);
  return script && RTL_SCRIPTS.has(script) ? "rtl" : "ltr";
}

export function isRtl(locale: string | null | undefined): boolean {
  return dir(locale) === "rtl";
}

/** Tag for `Intl.*` formatters ("en" → "en-GB"). */
export function intlLocale(locale: string | null | undefined): string {
  const code = normalizeLocale(locale) || DEFAULT_LOCALE;
  return INTL_OVERRIDES[code] ?? code;
}

/** The language's own name ("English", "العربية"); the code when unknown. */
export function localeDisplayName(locale: string): string {
  try {
    const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale);
    if (name && name.toLowerCase() !== locale.toLowerCase()) {
      return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
    }
  } catch {
    // Unknown tag: fall through.
  }
  return locale.toUpperCase();
}

/**
 * A language named in the reader's language, for use inside a sentence ("affiché en anglais",
 * "shown in English"): Intl's own casing, never capitalised. `localeDisplayName` is the
 * language's own name, for language switchers.
 */
export function languageNameIn(code: string, readerLocale: string): string {
  try {
    const name = new Intl.DisplayNames([readerLocale], { type: "language" }).of(code);
    if (name && name.toLowerCase() !== code.toLowerCase()) return name;
  } catch {
    // Unknown tag: fall through.
  }
  return code.toUpperCase();
}

export type LocaleMeta = {
  code: ShopLocale;
  dir: "rtl" | "ltr";
  /** Unicode script ("Latn", "Arab"): picks the typeface (`data-script` on the page). */
  script: string | null;
  intl: string;
  name: string;
};

export function localeMeta(locale: ShopLocale): LocaleMeta {
  return {
    code: locale,
    dir: dir(locale),
    script: localeScript(locale),
    intl: intlLocale(locale),
    name: localeDisplayName(locale),
  };
}

/**
 * `lang` and `dir` for content written in another language than the page's: a page the CMS serves in
 * its fallback language, for example (B18-1: Sapil's English home on the Arabic site read
 * "…or walk .through the whole gallery"). Nothing when it is the page's language or unknown, so the
 * page's own `<html lang dir>` applies.
 */
export function otherLanguageAttrs(
  contentLocale: string | null | undefined,
  pageLocale: string | null | undefined,
): { lang: string; dir: "rtl" | "ltr" } | Record<string, never> {
  const code = normalizeLocale(contentLocale);
  if (!code || !baseLanguage(code) || sameLanguage(code, pageLocale)) return {};
  let lang = code;
  try {
    lang = new Intl.Locale(code).toString();
  } catch {
    // Not a valid tag: keep the stored code.
  }
  return { lang, dir: dir(code) };
}
