/**
 * Money on the website: the one place that knows how many decimals a currency has
 * and how an amount is written. Every price, total, threshold and payment amount
 * the storefront shows or sends goes through here (both brands).
 *
 * - A currency's minor units (decimals) are ISO 4217's, the same as the backend's
 *   (`ISO_4217_MINOR_UNITS`): KWD/BHD/OMR/IQD have 3 ("KWD 10.120"), AED/USD/SAR 2,
 *   JPY 0. `Intl` only lays out the localized form, with these digits.
 * - Amounts arrive from the API as strings ("10.120") or numbers; both are accepted.
 * - Text is the same on the server and in the browser: the locale is the page's
 *   (`intlLocale`), never the device's, so hydration matches.
 * - A malformed currency code never breaks a page: the amount is shown with two
 *   decimals after the code, and the code is logged once.
 * - UAE dirhams and Saudi riyals are written with their central banks' signs, not "AED" / "SAR"
 *   (UAE-G900): see `CURRENCY_SIGNS`.
 */
import { intlLocale } from "@/lib/i18n/locales";
import { brandTrimsWholeAmounts } from "@/lib/brand/moneyStyle";

/** An amount as the API sends it: a number, or a decimal string ("10.120"). */
export type MoneyAmount = number | string;

/**
 * How a formatted amount reads.
 *
 * - `"code"` (default): the storefront's house style, "KWD 10.120": the ISO code, a
 *   space, then the amount with Latin digits, a "." decimal point and "," between thousands;
 *   dirhams and riyals with their sign instead of the code (see `CURRENCY_SIGNS`). It is
 *   the same in every page language, so it needs no locale.
 * - `"localized"`: the page language's own currency format (`Intl`, currency sign
 *   and order of that language, e.g. "10.120 د.ك.‏" in Arabic); dirhams and riyals again
 *   with their sign before the number. Needs `locale`.
 */
export type MoneyDisplay = "code" | "localized";

export type MoneyFormatOptions = {
  display?: MoneyDisplay;
  /** The page's locale ("ar", or an `Intl` tag); used by `"localized"`. Default: the shop's default. */
  locale?: string | null;
  /**
   * Leave the decimals off whole amounts ("AED 63" instead of "AED 63.00"). An amount
   * with a fraction always shows all of the currency's decimals ("KWD 10.120"). Left out: the
   * brand's own way (`money.trimWholeAmounts` in `brands/<brand>.ts`; Sapil trims, Swiss Arabian not).
   */
  trimWholeAmounts?: boolean;
  /**
   * The digits: `"latn"` (default), 0-9 with "." and ",", the site's style in every language (the
   * Gulf's online shops write Arabic prices this way too); `"arab"`, Eastern Arabic digits ٠-٩ with
   * the Arabic decimal mark "٫" (U+066B) and thousands mark "٬" (U+066C), never "." or ",", for a
   * market or campaign that asks for them. The currency sign or code and its place do not change.
   */
  numerals?: MoneyNumerals;
};

/** Digits an amount is written with (see `MoneyFormatOptions.numerals`). */
export type MoneyNumerals = "latn" | "arab";

const EASTERN_ARABIC_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";

/** A Latin-digit number ("1,250.500") in the digits asked for: "١٬٢٥٠٫٥٠٠" for `"arab"`. */
function inNumerals(number: string, numerals: MoneyNumerals | undefined): string {
  if (numerals !== "arab") return number;
  return number
    .replace(/[0-9]/g, (digit) => EASTERN_ARABIC_DIGITS[Number(digit)])
    .replace(/\./g, "\u066B")
    .replace(/,/g, "\u066C");
}

/** Minor units shown when the currency code cannot be read. */
const FALLBACK_DIGITS = 2;

/**
 * The UAE dirham sign (U+20C3): the Central Bank of the UAE's currency symbol (2025), in Unicode
 * since 18.0. Written directly before the number (no space: the glyph carries its own gap), in the
 * digits' size and weight, on the left of the number in Arabic too (the CBUAE's rules).
 */
export const DIRHAM_SIGN = "\u20C3";

/**
 * The Saudi riyal sign (U+20C1): the Saudi Central Bank's currency symbol (2025), in Unicode since
 * 17.0. Written to the left of the number in every language, with a space between (SAMA's rules);
 * a no-break space, so the two never part at a line end.
 */
export const SAUDI_RIYAL_SIGN = "\u20C1";

/**
 * Currencies written with their central bank's sign before the number instead of their ISO code
 * (UAE-G900; the Shopify stores already show these two signs). Systems do not all draw them yet: the
 * site ships a font with just these glyphs (`public/fonts/currency-signs-*.ttf`, CSS unicode-range,
 * `scripts/fonts/build-currency-signs.py`), first in every font stack. Other currencies keep their
 * code: Qatar and Kuwait have no official sign, and "$" alone is ambiguous on the Global store.
 */
const CURRENCY_SIGNS: Readonly<Record<string, { sign: string; gap: string }>> = Object.freeze({
  AED: { sign: DIRHAM_SIGN, gap: "" },
  SAR: { sign: SAUDI_RIYAL_SIGN, gap: "\u00A0" },
});

/** Left-to-right isolate around a signed amount: the sign stays left of its number on Arabic pages. */
const LRI = "\u2066";
const PDI = "\u2069";

/** The sign written for a currency instead of its code (AED → the dirham sign); null for the others. */
export function currencySign(currency: string | null | undefined): string | null {
  return CURRENCY_SIGNS[normalizeCurrency(currency)]?.sign ?? null;
}

/**
 * The sign and the gap its central bank asks for, to put right before a number the markup sets
 * itself (a price sticker): the dirham sign alone, the riyal sign and a no-break space; null for
 * currencies written with their code.
 */
export function currencySignPrefix(currency: string | null | undefined): string | null {
  const entry = CURRENCY_SIGNS[normalizeCurrency(currency)];
  return entry ? `${entry.sign}${entry.gap}` : null;
}

/** True when `text` is a currency's own sign (a `MoneyParts.currency` to draw whole, before the number). */
export function isCurrencySign(text: string | null | undefined): boolean {
  return Boolean(text) && Object.values(CURRENCY_SIGNS).some((entry) => entry.sign === text);
}

/** The sign, its gap and the number as one left-to-right run: the sign stays on the number's left. */
function withSign(entry: { sign: string; gap: string }, number: string): string {
  return `${LRI}${entry.sign}${entry.gap}${number}${PDI}`;
}

const digitsByCurrency = new Map<string, number>();
const reportedCodes = new Set<string>();

/** "kwd " → "KWD". */
export function normalizeCurrency(currency: string | null | undefined): string {
  return (currency ?? "").trim().toUpperCase();
}

/**
 * A currency code as data sends it, read strictly: "kwd " → "KWD"; null when it is missing or is
 * not a three-letter ISO 4217 code. There is no default currency: a market's prices are in its own
 * currency, so an unknown one stays unknown (null) and is never replaced with another market's.
 */
export function readCurrencyCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = normalizeCurrency(value);
  return /^[A-Z]{3}$/.test(code) ? code : null;
}

/** The first readable currency code among `values`, in order of trust; null when none is. */
export function firstCurrencyCode(...values: unknown[]): string | null {
  for (const value of values) {
    const code = readCurrencyCode(value);
    if (code) return code;
  }
  return null;
}

function reportInvalidCurrency(code: string): void {
  if (reportedCodes.has(code)) return;
  reportedCodes.add(code);
  console.warn(`[money] unreadable currency code ${JSON.stringify(code)}; showing ${FALLBACK_DIGITS} decimals`);
}

/**
 * ISO 4217 minor units (List One, "Minor unit" column) for every currency that does not
 * have 2. This is the standard itself, the same table as the backend's
 * `src/common/money/currency-minor-units.ts`, which rounds and sends every amount with it;
 * a test in each repository pins the list, so the website never rounds a total differently
 * from the cart, the payment or D365.
 *
 * Not `Intl`'s own digits: those are CLDR's display habits, which drop real minor units for
 * some currencies (IQD shown with 0 decimals though it has 3).
 */
export const ISO_4217_MINOR_UNITS: Readonly<Record<string, number>> = Object.freeze({
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  LYD: 3,
  OMR: 3,
  TND: 3,
  BIF: 0,
  CLP: 0,
  DJF: 0,
  GNF: 0,
  ISK: 0,
  JPY: 0,
  KMF: 0,
  KRW: 0,
  PYG: 0,
  RWF: 0,
  UGX: 0,
  UYI: 0,
  VND: 0,
  VUV: 0,
  XAF: 0,
  XOF: 0,
  XPF: 0,
  CLF: 4,
  UYW: 4,
});

const ISO_CODE = /^[A-Z]{3}$/;

/** The digits for a valid ISO 4217 code, or null when there is no code or it is not one. */
function readDigits(code: string): number | null {
  if (!code) return null;
  const cached = digitsByCurrency.get(code);
  if (cached != null) return cached;
  if (!ISO_CODE.test(code)) {
    reportInvalidCurrency(code);
    return null;
  }
  const digits = ISO_4217_MINOR_UNITS[code] ?? 2;
  digitsByCurrency.set(code, digits);
  return digits;
}

/** The currency's minor units (ISO 4217): KWD 3, AED 2, JPY 0; 2 for an unreadable code. */
export function currencyDigits(currency: string | null | undefined): number {
  return readDigits(normalizeCurrency(currency)) ?? FALLBACK_DIGITS;
}

/** A money value from the API ("63.00", 63, " 10.120 ") as a number; null when missing or not a number. */
export function parseMoney(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

/**
 * Whether `text` is a plain, non-negative decimal amount with at most the currency's
 * decimals: "10.120" or "10.12" for KWD, "65.00" for AED, "1500" for JPY (not "1,500" or "AED 65").
 */
export function isDecimalAmount(text: string | null | undefined, currency: string | null | undefined): boolean {
  const match = /^\d+(?:\.(\d+))?$/.exec((text ?? "").trim());
  return match != null && (match[1]?.length ?? 0) <= currencyDigits(currency);
}

function toNumber(amount: MoneyAmount): number {
  return parseMoney(amount) ?? Number.NaN;
}

/** `value × 10^exponent`, done on the decimal text so 1.005 × 100 is 100.5, not 100.49999999999999. */
function shiftDecimal(value: number, exponent: number): number {
  const [mantissa, power = "0"] = String(value).split("e");
  return Number(`${mantissa}e${Number(power) + exponent}`);
}

/** Round half away from zero at `digits` decimals (as `Intl` does), without binary drift (1.005 → 1.01). */
function roundTo(value: number, digits: number): number {
  const sign = value < 0 ? -1 : 1;
  const result = sign * shiftDecimal(Math.round(shiftDecimal(Math.abs(value), digits)), -digits);
  return Object.is(result, -0) ? 0 : result;
}

/** The amount rounded to the currency's minor units (KWD 10.1204 → 10.12; AED 19.755 → 19.76). */
export function roundMoney(amount: MoneyAmount, currency: string | null | undefined): number {
  const n = toNumber(amount);
  return Number.isFinite(n) ? roundTo(n, currencyDigits(currency)) : Number.NaN;
}

/**
 * The amount as a plain decimal string with exactly the currency's minor units, for
 * machines (JSON-LD `price`, payment widgets, analytics): KWD 10.12 → "10.120",
 * AED 250 → "250.00", JPY 1500 → "1500". Empty for a missing amount.
 */
export function toDecimalString(amount: MoneyAmount, currency: string | null | undefined): string {
  const n = toNumber(amount);
  if (!Number.isFinite(n)) return "";
  const digits = currencyDigits(currency);
  return roundTo(n, digits).toFixed(digits);
}

/** The amount in the currency's minor units, as an integer (KWD 10.12 → 10120, AED 10.5 → 1050, JPY 1500 → 1500). */
export function toMinorUnits(amount: MoneyAmount, currency: string | null | undefined): number {
  const n = toNumber(amount);
  if (!Number.isFinite(n)) return Number.NaN;
  const digits = currencyDigits(currency);
  return Math.round(shiftDecimal(roundTo(n, digits), digits));
}

/** An integer amount in minor units back to the major amount (KWD 10120 → 10.12). */
export function fromMinorUnits(minor: number, currency: string | null | undefined): number {
  return Number.isFinite(minor) ? shiftDecimal(minor, -currencyDigits(currency)) : Number.NaN;
}

type Resolved = { code: string; digits: number; valid: boolean; value: number; minimumDigits: number };

function resolve(amount: MoneyAmount, currency: string | null | undefined, trimWholeAmounts: boolean): Resolved | null {
  const n = toNumber(amount);
  if (!Number.isFinite(n)) return null;
  const code = normalizeCurrency(currency);
  const read = readDigits(code);
  const digits = read ?? FALLBACK_DIGITS;
  const value = roundTo(n, digits);
  const minimumDigits = trimWholeAmounts && Number.isInteger(value) ? 0 : digits;
  return { code, digits, valid: read != null, value, minimumDigits };
}

/**
 * "250.00", "10.120", "2,565.94": Latin digits, "." decimal, "," between thousands (the house
 * style's number; grouping added 2026-12-11, the owner, so "2565.94" reads at a glance).
 */
function plainNumber(r: Resolved): string {
  const fixed = r.value.toFixed(r.minimumDigits === 0 ? 0 : r.digits);
  const [whole, decimals] = fixed.split(".");
  const sign = whole.startsWith("-") ? "-" : "";
  const digits = sign ? whole.slice(1) : whole;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals == null ? `${sign}${grouped}` : `${sign}${grouped}.${decimals}`;
}

/** Joins the code and the number the house way ("KWD 10.120"; the sign for AED / SAR; just the number without a code). */
function codeFirst(code: string, number: string): string {
  const sign = CURRENCY_SIGNS[code];
  if (sign) return withSign(sign, number);
  return code ? `${code} ${number}` : number;
}

/** The page language's number for an amount, with Latin digits like every price on the site. */
function localizedNumber(r: Resolved, locale: string | null | undefined): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    numberingSystem: "latn",
    minimumFractionDigits: r.minimumDigits,
    maximumFractionDigits: r.digits,
  }).format(r.value);
}

/**
 * An amount for a shopper to read: "KWD 10.120", "JPY 1500", dirhams and riyals with their sign
 * (see `MoneyDisplay` and `MoneyFormatOptions`). Empty for a missing or unreadable amount.
 */
export function formatMoney(
  amount: MoneyAmount,
  currency: string | null | undefined,
  options: MoneyFormatOptions = {},
): string {
  const r = resolve(amount, currency, options.trimWholeAmounts ?? brandTrimsWholeAmounts());
  if (!r) return "";
  if (options.display === "localized" && r.valid) {
    const sign = CURRENCY_SIGNS[r.code];
    if (sign) return withSign(sign, inNumerals(localizedNumber(r, options.locale), options.numerals));
    return new Intl.NumberFormat(intlLocale(options.locale), {
      style: "currency",
      currency: r.code,
      numberingSystem: options.numerals ?? "latn",
      minimumFractionDigits: r.minimumDigits,
      maximumFractionDigits: r.digits,
    }).format(r.value);
  }
  return codeFirst(r.code, inNumerals(plainNumber(r), options.numerals));
}

/**
 * A formatted amount split into the currency and the number (for a large total: `<small>KWD</small> 105`).
 * A currency with its own sign (`currencySign`) is drawn whole, directly before the number at its size.
 */
export type MoneyParts = { currency: string; amount: string };

/**
 * `formatMoney` in two parts. `"code"`: the ISO code and the house-style number;
 * `"localized"`: the page language's currency sign ("د.إ.") and its number (grouped).
 * Null for a missing or unreadable amount.
 */
export function formatMoneyParts(
  amount: MoneyAmount,
  currency: string | null | undefined,
  options: MoneyFormatOptions = {},
): MoneyParts | null {
  const r = resolve(amount, currency, options.trimWholeAmounts ?? brandTrimsWholeAmounts());
  if (!r) return null;
  const sign = r.valid ? CURRENCY_SIGNS[r.code] : undefined;
  if (sign) {
    const number = options.display === "localized" ? localizedNumber(r, options.locale) : plainNumber(r);
    return { currency: sign.sign, amount: `${sign.gap}${inNumerals(number, options.numerals)}` };
  }
  if (options.display === "localized" && r.valid) {
    const tag = intlLocale(options.locale);
    const number = new Intl.NumberFormat(tag, {
      numberingSystem: options.numerals ?? "latn",
      minimumFractionDigits: r.minimumDigits,
      maximumFractionDigits: r.digits,
    }).format(r.value);
    const sign =
      new Intl.NumberFormat(tag, { style: "currency", currency: r.code })
        .formatToParts(r.value)
        .find((part) => part.type === "currency")?.value ?? r.code;
    return { currency: sign, amount: number };
  }
  return { currency: r.code, amount: inNumerals(plainNumber(r), options.numerals) };
}

/**
 * A price the API sent as text ("AED 240.00", "SAR 1,250.50"), drawn like every other price on
 * the site: with the currency's sign where it has one (UAE-G900). Promotion rails in the bag got
 * text from the API and printed it as-is, so they still read "AED 240.00" (Azure dev QA-12c).
 * Text that is not "<code> <amount>" is returned unchanged. `options`: a brand's own money style
 * (Sapil: no ".00" on whole amounts), the platform default when left out.
 */
export function formatPriceText(text: string | null | undefined, options?: MoneyFormatOptions): string | null {
  if (!text) return text ?? null;
  const match = /^\s*([A-Za-z]{3})\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*$/.exec(text);
  if (!match) return text;
  const amount = Number(match[2].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return text;
  return formatMoney(amount, match[1].toUpperCase(), options) || text;
}
