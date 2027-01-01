import en from "@/messages/en.json";
import { DEFAULT_LOCALE, intlLocale, isLocale, isRtl, type ShopLocale } from "./locales";
import { brandDisplayName } from "@/lib/brand";
import { currentSiteHost } from "@/lib/site/currentSite";

/**
 * UI wording: one JSON file per locale in `src/messages/{locale}.json`.
 *
 * - English (`en.json`) is the reference: it defines every key, and any key a
 *   translation leaves out falls back to English.
 * - `{name}` placeholders are filled from `values`.
 * - Plurals are objects keyed by `Intl.PluralRules` category
 *   (`zero`/`one`/`two`/`few`/`many`/`other`) with a `{count}` placeholder.
 */
export type Messages = typeof en;
export type MessageKey = keyof Messages;
export type MessageValues = Record<string, string | number>;
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type MessageValue = string | PluralForms;
export type MessageDictionary = Partial<Record<MessageKey, MessageValue>> & Record<string, MessageValue>;
export type Translator = (key: MessageKey, values?: MessageValues) => string;

const ENGLISH = en as unknown as Record<string, MessageValue>;

const SAFE_CODE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

const loaded = new Map<string, Promise<MessageDictionary>>();

async function importMessages(locale: string): Promise<MessageDictionary> {
  if (locale === "en") return ENGLISH as MessageDictionary;
  if (!SAFE_CODE.test(locale)) return {};
  try {
    // Every `src/messages/*.json` file is bundled: a new language only needs its file.
    const mod = (await import(`../../messages/${locale}.json`)) as {
      default?: MessageDictionary;
    };
    return (mod.default ?? (mod as unknown as MessageDictionary)) || {};
  } catch {
    return {};
  }
}

/**
 * The message files a locale reads, least specific first, each over the one
 * before and all over English: "fr-ca" → ["fr", "fr-ca"]; "ar" → ["ar"]. The
 * same order as the backend's wording (exact, then base language, then English).
 */
export function messageFilesFor(locale: string): string[] {
  const base = locale.split("-")[0];
  return base && base !== locale ? [base, locale] : [locale];
}

/**
 * English shown on a page in another language is never silent: outside production the keys that
 * fall back are named once per language and file. Every such key must be on the owner's content
 * list (src/lib/i18n/translations-pending.json; `npm run i18n:check` fails otherwise).
 */
export function reportUntranslated(
  label: string,
  locale: string,
  keys: readonly string[],
  files: ReadonlyArray<Record<string, unknown>>,
): string[] {
  if (locale === DEFAULT_LOCALE) return [];
  const missing = keys.filter((key) => key !== "$comment" && !files.some((file) => Object.hasOwn(file, key)));
  if (missing.length && process.env.NODE_ENV !== "production") {
    console.warn(
      `[i18n] ${label}: ${missing.length} text(s) shown in English until translated (translations-pending.json): ${missing.slice(0, 20).join(", ")}${missing.length > 20 ? ", …" : ""}`,
    );
  }
  return missing;
}

/** The locale's messages over its base language's, over English (key by key). */
export function loadMessages(locale: ShopLocale): Promise<MessageDictionary> {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  let pending = loaded.get(code);
  if (!pending) {
    pending = Promise.all(messageFilesFor(code).map(importMessages)).then((files) => {
      reportUntranslated(`src/messages/${code}.json`, code, Object.keys(ENGLISH), files);
      return Object.assign({}, ENGLISH, ...files) as MessageDictionary;
    });
    loaded.set(code, pending);
  }
  return pending;
}

const clientLoaded = new Map<string, Promise<MessageDictionary>>();

/**
 * What the browser needs of a locale's wording (UAE-G841): only the entries that differ from
 * English. English is in the browser bundle already (this module imports it) and every key falls
 * back to it (`formatMessage`), so an English page sends nothing and an Arabic page sends its own
 * translations only. Before, every page's HTML carried the whole merged catalogue (3,100+ keys,
 * about 200 KB) again.
 */
export function loadClientMessages(locale: ShopLocale): Promise<MessageDictionary> {
  const code = isLocale(locale) ? locale : DEFAULT_LOCALE;
  let pending = clientLoaded.get(code);
  if (!pending) {
    pending = loadMessages(code).then((all) => {
      const own: MessageDictionary = {};
      for (const [key, value] of Object.entries(all)) {
        if (value !== undefined && !sameValue(value, ENGLISH[key])) own[key] = value;
      }
      return own;
    });
    clientLoaded.set(code, pending);
  }
  return pending;
}

function sameValue(a: MessageValue, b: MessageValue | undefined): boolean {
  if (b === undefined) return false;
  if (typeof a === "string" || typeof b === "string") return a === b;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if ((a as Record<string, string | undefined>)[k] !== (b as Record<string, string | undefined>)[k]) return false;
  }
  return true;
}

/** First-strong isolate … pop directional isolate: a value keeps its own direction inside the sentence. */
const FSI = "\u2068";
const PDI = "\u2069";

/** A plain number ("3", "1,234") or right-to-left words only: already reads right in an Arabic sentence. */
const PLAIN_NUMBER = /^[\d.,\u066B\u066C]+$/;
const RTL_WORDS_ONLY = /^[\s\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]+$/;

/** An isolated part with no other isolate inside it. */
const ISOLATED_PART = /[\u2066-\u2068][^\u2066-\u2069]*\u2069/g;

/**
 * Only what stands outside isolated parts counts. A phrase made of them ("12:00 pm – 2:00 pm, 4:00 pm – 11:00 pm") has no
 * letter of its own, so an isolate around it would read left to right and put the last part first.
 */
function needsIsolate(value: string): boolean {
  let own = value;
  for (let before = ""; before !== own; ) {
    before = own;
    own = own.replace(ISOLATED_PART, "");
  }
  return /[\p{L}\p{N}\p{S}]/u.test(own) ? !PLAIN_NUMBER.test(own) && !RTL_WORDS_ONLY.test(own) : own === value && value !== "";
}

/**
 * Fills `{name}` with its value. `isolate` (right-to-left pages): a value that can reorder (Latin
 * words, "+965 …", an email, "#SA-1001", "AED 250.00") becomes a bidi isolate, so it keeps its own
 * order and never mixes with the Arabic around it (UAE-G922: the phone number read reordered).
 * Like Fluent's `useIsolating`. The marks are invisible and not read aloud.
 */
function fill(template: string, values?: MessageValues, isolate = false): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (!(name in values)) return match;
    const value = String(values[name]);
    return isolate && needsIsolate(value) ? `${FSI}${value}${PDI}` : value;
  });
}

/** The bidi marks `fill` adds, removed: for text that leaves the page (sent to a server). */
export function withoutBidiIsolates(text: string): string {
  return text.replace(/[\u2066-\u2069]/g, "");
}

function pluralCategory(locale: string, count: number): Intl.LDMLPluralRule {
  try {
    return new Intl.PluralRules(intlLocale(locale)).select(count);
  } catch {
    return count === 1 ? "one" : "other";
  }
}

const RTL_LETTER = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

/** Whether a template says something itself, next to the values it is filled with. */
function hasWords(template: string): boolean {
  return /\p{L}/u.test(template.replace(/\{\w+\}/g, ""));
}

/** One message, interpolated (and pluralised by `values.count`). */
export function formatMessage(
  locale: ShopLocale,
  messages: Record<string, MessageValue | undefined>,
  key: string,
  values?: MessageValues,
): string {
  const own = messages[key];
  const entry = own ?? ENGLISH[key];
  if (entry === undefined) return key;
  const isolate = isRtl(locale);
  // An English text still waiting for its translation (translations-pending.json) on a right-to-left
  // page reads left to right as a whole, never mixed into the Arabic around it ("18 Ends ديسمبر",
  // "Your الإمارات … bag", tester 2026-12-13). Invisible and not read aloud.
  // A text of no words ("{from}–{to}") is the same in every language, so it waits for nothing: with
  // Arabic in it ("12:00 م–2:00 م") it reads as Arabic; figures alone ("+3", "100 – 200") left to right.
  const pending = isolate && (own === undefined || own === ENGLISH[key]);
  const wrap = (template: string, text: string) =>
    pending && (hasWords(template) || !RTL_LETTER.test(text)) ? `${FSI}${text}${PDI}` : text;
  if (typeof entry === "string") return wrap(entry, fill(entry, values, isolate));
  const count = Number(values?.count ?? 0);
  // Exact zero gets its own form where a translation has one ("No products").
  const form =
    (count === 0 ? entry.zero : undefined) ??
    entry[pluralCategory(locale, count)] ??
    entry.other;
  // A plural's count reads in the page's number format, with Latin digits like prices.
  const shown = typeof values?.count === "number" ? { ...values, count: formatCount(locale, values.count) } : values;
  return wrap(form, fill(form, shown, isolate));
}

function formatCount(locale: string, count: number): string {
  try {
    return new Intl.NumberFormat(intlLocale(locale), { numberingSystem: "latn" }).format(count);
  } catch {
    return String(count);
  }
}

/**
 * A translator for a locale. `brandName` (UAE-G1265) fills `{brand}` in every message, so shared
 * wording names the shop it is shown on ("Swiss Arabian", "سابيل" …) and never hard-codes one; a
 * `brand` value the caller passes wins. Without it `{brand}` is left to the caller (specs).
 */
export function createTranslator(
  locale: ShopLocale,
  messages: Record<string, MessageValue | undefined>,
  brandName?: string,
): Translator {
  if (brandName === undefined) return (key, values) => formatMessage(locale, messages, key, values);
  return (key, values) => formatMessage(locale, messages, key, { brand: brandName, ...values });
}

/**
 * Server: a translator for a locale (loads its message file once), `{brand}` filled with the
 * brand of the address this render is for (`host`, else the page's `[site]`, else this build's).
 */
export async function getTranslator(locale: ShopLocale, host?: string | null): Promise<Translator> {
  const brandName = brandDisplayName(locale, host ?? (await currentSiteHost()));
  return createTranslator(locale, await loadMessages(locale), brandName);
}

/**
 * Whether the served language has its own text for `key`, not the English one waiting for its
 * translation (translations-pending.json). English (the reference language) always has its own.
 * `english`: the reference wording these messages fall back to (the site's, or a brand's).
 */
export function hasOwnText(
  locale: ShopLocale,
  messages: Record<string, MessageValue | undefined>,
  key: string,
  english: Record<string, MessageValue | undefined> = ENGLISH,
): boolean {
  // English first: the browser is sent no English messages (its bundle has them, UAE-G841), so an
  // empty dictionary must not read as "English lacks this sentence" (user, 2026-12-15: "You've
  // unlocked free shipping" with the method on a second line, in English).
  if (locale.toLowerCase().split("-")[0] === "en") return english[key] !== undefined || messages[key] !== undefined;
  const own = messages[key];
  if (own === undefined) return false;
  return !sameValue(own, english[key]);
}

/**
 * The first of `keys` the served language has its own text for; else the last one. Put the most
 * specific sentence first and the plain one last: a specific sentence still in English would carry a
 * translated value inside it ("Free توصيل عادي unlocked", B13-6), so the plain one is used instead,
 * whole, in one language.
 */
export function firstOwnText<K extends string>(has: (key: K) => boolean, keys: readonly [K, ...K[]]): K {
  return keys.find((key) => has(key)) ?? keys[keys.length - 1]!;
}

/** English wording, available synchronously (fallbacks outside a locale route). */
const englishMessages = createTranslator("en", ENGLISH);
/** English outside a page's provider; `{brand}` is the brand of the address it runs on. */
export const englishTranslator: Translator = (key, values) =>
  englishMessages(key, { brand: brandDisplayName("en"), ...values });
