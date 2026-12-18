import { intlLocale } from "@/lib/i18n/locales";

/** "12 March 2026" in the page's language (no time: an article's day is what readers need). */
export function articleDate(value: string | null | undefined, locale: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric" }).format(date);
}
