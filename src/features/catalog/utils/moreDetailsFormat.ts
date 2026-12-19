import { intlLocale } from "@/lib/i18n/locales";
import type { StorefrontMetafieldDisplay } from "../types/storefrontMetafields";

/** The block's own words, from each brand's message files. */
export type MoreDetailsWords = {
  yes: string;
  no: string;
  /** Screen-reader note on a link to another site ("(opens in a new tab)"). */
  newTab: string;
  /** A number with its unit ("{value} g"); null when the brand has no wording for that unit. */
  withUnit: (unit: string, value: string) => string | null;
};

/** The weight units the backend sends (`display.unit`), each worded in the message files. */
export const WEIGHT_UNITS = ["g", "kg", "oz", "lb"] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

export function isWeightUnit(unit: string): unit is WeightUnit {
  return (WEIGHT_UNITS as readonly string[]).includes(unit);
}

export type MoreDetailsFormat = {
  locale: string;
  /** The market's time zone: a date and time reads the same on the server and in any browser. */
  timeZone: string;
  words: MoreDetailsWords;
};

/** A number in the page language's format, Latin digits like every price and count on the site. */
export function formatDetailNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    numberingSystem: "latn",
    maximumFractionDigits: 3,
  }).format(value);
}

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A date in the page language. A calendar day ("2026-12-19") is that day everywhere (read in UTC,
 * never shifted by a time zone); a date and time reads in the market's time zone.
 */
export function formatDetailDate(iso: string, withTime: boolean, locale: string, timeZone: string): string {
  const calendarDay = DAY_ONLY.test(iso);
  const date = new Date(calendarDay ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    numberingSystem: "latn",
    dateStyle: "long",
    ...(withTime ? { timeStyle: "short" as const } : {}),
    timeZone: calendarDay && !withTime ? "UTC" : timeZone,
  }).format(date);
}

/** Several values in one line, joined the page language's way ("Spring, Summer"). */
export function formatDetailList(items: readonly string[], locale: string): string {
  try {
    return new Intl.ListFormat(intlLocale(locale), { style: "short", type: "unit" }).format(items);
  } catch {
    return items.join(", ");
  }
}

/** The text of a value that reads as words (text, number, yes/no, date); null for links, files, lists. */
export function detailText(display: StorefrontMetafieldDisplay, format: MoreDetailsFormat): string | null {
  switch (display.kind) {
    case "text":
      return display.text;
    case "number": {
      const value = formatDetailNumber(display.value, format.locale);
      if (!display.unit) return value;
      // A unit without wording is shown as the code the store keeps (an identifier, never translated).
      return format.words.withUnit(display.unit, value) ?? `${value} ${display.unit}`;
    }
    case "boolean":
      return display.value ? format.words.yes : format.words.no;
    case "date":
      return formatDetailDate(display.value, display.withTime, format.locale, format.timeZone);
    default:
      return null;
  }
}
