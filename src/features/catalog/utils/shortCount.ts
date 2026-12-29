import { intlLocale } from "@/lib/i18n/locales";

/**
 * A count for a small place: 999 as it is, 1,234 as "1.2K", 12,345 as "12K", in the shopper's
 * language. Never rounded up: 1,999 is "1.9K", not "2K".
 */
export function shortCount(count: number, locale: string): string {
  if (count < 1000) return String(count);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(count)) - (Math.floor(Math.log10(count)) % 3 || 1));
  return new Intl.NumberFormat(intlLocale(locale), { notation: "compact", numberingSystem: "latn" }).format(
    Math.floor(count / step) * step,
  );
}
