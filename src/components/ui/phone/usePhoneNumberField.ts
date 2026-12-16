"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import examples from "libphonenumber-js/examples.mobile.json";
import metadata from "libphonenumber-js/metadata.min.json";
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopHasOwnText, useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMarket } from "@/providers/MarketProvider";
import { useDestinationCountries } from "@/features/markets/hooks/useDestinationCountries";

function asCountry(code: string | null | undefined): CountryCode | null {
  const upper = code?.trim().toUpperCase();
  return upper && (getCountries() as string[]).includes(upper) ? (upper as CountryCode) : null;
}

export function countryName(country: string, locale = "en"): string {
  try {
    return new Intl.DisplayNames([locale === "en" ? "en" : intlLocale(locale)], { type: "region" }).of(country) ?? country;
  } catch {
    return country;
  }
}

/**
 * E.164 from the picker country + whatever was typed in the number box.
 * Shoppers often type the dial code again (`971 50…` next to `+971`) or a
 * trunk zero (`050…`); once that reads as a valid number, keep only the
 * national part so we never send `+971971…`.
 */
export function toE164(country: CountryCode, typed: string): string {
  const digits = typed.replace(/\D/g, "");
  if (!digits) return "";
  const dial = getCountryCallingCode(country);
  const plain = `+${dial}${digits}`;
  // `.number` is the canonical form: `+9710501…` comes back as `+971501…`.
  const asTyped = parsePhoneNumberFromString(plain);
  if (asTyped?.isValid()) return asTyped.number;
  const asNational = parsePhoneNumberFromString(digits, country);
  if (asNational?.isValid() && asNational.countryCallingCode === dial) {
    return asNational.number;
  }
  return plain;
}

/** Digits typed before the number parses: drop a leading dial code if present. */
function stripDialCode(raw: string, country: CountryCode): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const dial = getCountryCallingCode(country);
  const national = digits.startsWith(dial) ? digits.slice(dial.length) : digits;
  return new AsYouType(country).input(national);
}

/**
 * The country of a number typed in international form (digits after `+`/`00`), as far as the
 * digits tell: "971…" → AE, "9665…" → SA. A dial code shared by several countries uses its main
 * one (+1 → US) until more digits decide. Undefined while no dial code is recognised.
 */
export function internationalCountry(digits: string): CountryCode | undefined {
  if (!digits) return undefined;
  const typed = new AsYouType();
  typed.input(`+${digits}`);
  const callingCode = typed.getCallingCode();
  const mainForCode = callingCode
    ? (metadata.country_calling_codes as Record<string, string[]>)[callingCode]?.[0]
    : undefined;
  return asCountry(typed.getCountry()) ?? asCountry(mainForCode) ?? undefined;
}

/** A stored number for reading ("+971501234567" → "+971 50 123 4567"); kept as it is when it doesn't parse. */
export function formatPhoneNumber(e164: string | null | undefined): string {
  const value = (e164 ?? "").trim();
  if (!value) return "";
  return parsePhoneNumberFromString(value)?.formatInternational() ?? value;
}

/** A mobile number of that country as the shopper types it ("50 123 4567" for AE, "51 234 5678" for SA). */
export function exampleNationalNumber(country: CountryCode): string {
  const example = getExampleNumber(country, examples);
  return example ? new AsYouType(country).input(example.nationalNumber) : "";
}

/** The same example spaced for reading in a sentence ("50 123 4567"), without the dial code the picker shows. */
export function readableExampleNumber(country: CountryCode): string {
  const example = getExampleNumber(country, examples);
  return example ? example.formatInternational().replace(`+${example.countryCallingCode}`, "").trim() : "";
}

/**
 * The example for the country a (possibly unfinished) number was typed for, so
 * an error message matches the picker: "+974 12" → Qatar's "3312 3456". A dial
 * code shared by several countries uses its main one (+1 → US); an empty number
 * uses `fallback` (the market's country). Empty when neither names a country.
 */
export function exampleForNumber(e164: string, fallback: string | null | undefined): string {
  const country = internationalCountry(e164.replace(/\D/g, "")) ?? asCountry(fallback);
  return country ? exampleNationalNumber(country) : "";
}

/**
 * The countries the picker shows first: the brand's own markets', in the order the backend lists
 * them, without repeats. Read from `/storefront/markets`, never a fixed list.
 */
export function marketCountries(regions: ReadonlyArray<{ countryCode?: string | null }>): CountryCode[] {
  const out: CountryCode[] = [];
  for (const region of regions) {
    const code = asCountry(region.countryCode);
    if (code && !out.includes(code)) out.push(code);
  }
  return out;
}

/** A complete, valid number (E.164). */
export function isValidMobile(e164: string): boolean {
  try {
    return Boolean(e164) && isValidPhoneNumber(e164);
  } catch {
    return false;
  }
}

/**
 * Country picker + national number for every brand's phone field. The parent
 * always receives one E.164 string; `libphonenumber-js` supplies dial codes
 * and validation. An empty field starts on the selected market's country;
 * pasting "+9665…" switches the picker to Saudi Arabia. Each brand draws the
 * trigger, list and input; this holds the behaviour.
 */
export function usePhoneNumberField({
  value,
  onChange,
  defaultCountry,
}: {
  value: string;
  onChange: (value: string) => void;
  /** The country an empty field starts on, over the market's (checkout: the delivery country, UAE-G825). */
  defaultCountry?: string | null;
}) {
  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  const locale = useShopLocale();
  const parsed = value ? parsePhoneNumberFromString(value) : undefined;
  const market = useMarket();
  // The selected market's country; for a market that delivers to several countries (Global) the
  // visitor's own country when it delivers there, else none (UAE-G908: Global started on +1, its
  // nominal country). None until the market is known (the picker then waits on no country and a
  // number typed with its "+" dial code still chooses its own). Never a default one.
  const { startCountry } = useDestinationCountries();
  const marketCountry = asCountry(defaultCountry) ?? asCountry(startCountry);
  const preferred = useMemo(() => marketCountries(market.regionOptions), [market.regionOptions]);
  const [country, setCountry] = useState<CountryCode | null>(
    (parsed?.country as CountryCode | undefined) ?? marketCountry,
  );
  // Follow a market switch while nothing has been typed yet.
  const [lastMarketCountry, setLastMarketCountry] = useState(marketCountry);
  if (marketCountry !== lastMarketCountry) {
    setLastMarketCountry(marketCountry);
    if (!value) setCountry(marketCountry);
  }
  const inputRef = useRef<HTMLInputElement>(null);
  // An international number whose dial code is not complete yet ("+", "+4", "00", "0097"): shown
  // as typed until the dial code names a country (UAE-G908). Without it the box shows the
  // national number only, so the "+" vanished and the next digits were read as a number of the
  // market's country (+1 on Global).
  const [draft, setDraft] = useState<string | null>(null);

  const activeCountry: CountryCode | null = (parsed?.country as CountryCode | undefined) ?? country;
  const national = parsed
    ? parsed.nationalNumber.toString()
    : activeCountry
      ? stripDialCode(value, activeCountry)
      : value.replace(/\D/g, "");
  const dial = activeCountry ? getCountryCallingCode(activeCountry) : "";

  const countries = useMemo(() => {
    const all = getCountries();
    const rest = all
      .filter((code) => !preferred.includes(code))
      .map((code) => ({ code, name: countryName(code, locale), dial: getCountryCallingCode(code) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
    return [
      ...preferred.filter((code) => all.includes(code)).map((code) => ({
        code,
        name: countryName(code, locale),
        dial: getCountryCallingCode(code),
      })),
      ...rest,
    ];
  }, [locale, preferred]);

  // A prefilled number with the dial code doubled (`+971971…`) is repaired once.
  useEffect(() => {
    if (!value || !activeCountry || isValidPhoneNumber(value)) return;
    const repaired = toE164(activeCountry, national);
    if (repaired !== value && isValidPhoneNumber(repaired)) onChange(repaired);
  }, [value, activeCountry, national, onChange]);

  // The field's own check, for forms that read the browser's validity (checkout shows this text
  // under the field): a number the payment providers will reject must not be submitted (Tabby
  // fails the whole session on it). It says which country's number is expected, with an example; a
  // number begun with "+" whose country isn't known yet is incomplete too.
  const incomplete = Boolean(value ? !isValidPhoneNumber(value) : draft);
  const example = activeCountry ? exampleNationalNumber(activeCountry) : "";
  const invalidText = !incomplete
    ? ""
    : // A language without this sentence yet gets its own plain one, never half English.
      activeCountry && example && !draft && hasOwn("phone.invalidFor")
      ? t("phone.invalidFor", { country: countryName(activeCountry, locale), example: readableExampleNumber(activeCountry) })
      : t("phone.invalid");
  useEffect(() => {
    inputRef.current?.setCustomValidity(invalidText);
  }, [invalidText]);

  return {
    /** The chosen country; null while neither the number nor the market names one. */
    country: activeCountry,
    countryLabel: activeCountry ? countryName(activeCountry, locale) : "",
    /** The number box's example, for the chosen country ("" without one). */
    example,
    dial,
    /** What the number box shows: the national number, or an international one being typed. */
    national: draft ?? national,
    /** Every country, the Gulf markets first (the picker searches them). */
    countries,
    inputRef,
    /** Choose a country from the list (keeps the typed number). */
    pick(nextCountry: CountryCode) {
      setDraft(null);
      setCountry(nextCountry);
      onChange(toE164(nextCountry, national));
    },
    /**
     * The number box changed. Shoppers type or paste a number however they know it (and the
     * browser's autofill gives the full international form), so all of these are read:
     * `+971 50 123 4567`, `00971501234567`, `971501234567`, `0501234567`, `50 123 4567`.
     * A number given with `+` or `00` chooses its own country; digits only, never more than
     * E.164 allows (15).
     */
    type(raw: string) {
      const international = /^\s*(\+|00)/.test(raw);
      const digits = raw.replace(/\D/g, "");
      if (international) {
        const full = (raw.trim().startsWith("+") ? digits : digits.replace(/^00/, "")).slice(0, 15);
        // A whole valid number names its own country (+44 7911… is GB, not GG, which shares +44).
        const whole = full ? parsePhoneNumberFromString(`+${full}`) : undefined;
        const next = (whole?.isValid() ? asCountry(whole.country) : null) ?? internationalCountry(full);
        if (!next) {
          // The dial code is not complete yet: keep what was typed, the "+" included.
          setDraft(raw.trim().startsWith("+") ? `+${full}` : `00${full}`);
          onChange("");
          return;
        }
        setDraft(null);
        const nextDial = getCountryCallingCode(next);
        setCountry(next);
        onChange(toE164(next, full.startsWith(nextDial) ? full.slice(nextDial.length) : full));
        return;
      }
      setDraft(null);
      if (!activeCountry) {
        // No country chosen or known: the digits are read as an international number.
        const full = digits.slice(0, 15);
        const found = internationalCountry(full);
        if (found) setCountry(found);
        onChange(full ? `+${full}` : "");
        return;
      }
      setCountry(activeCountry);
      onChange(toE164(activeCountry, digits.slice(0, 15)));
    },
  };
}
