import { baseLanguage, normalizeLocale } from "@/lib/i18n/locales";

/**
 * A row the server names for shoppers (an applied offer, a line's offer tag, a bag offer): its
 * `label` (or `title`) is in the language the request asked for, and `labels` holds the name in
 * every language it has (`{ en, ar, … }`, QA-97).
 */
export type ShopperLabelled = {
  label?: string | null;
  title?: string | null;
  labels?: Readonly<Record<string, string>> | null;
};

/**
 * The offer's name for a page in `locale`: its name in that language (exact, then base language)
 * from `labels`, else the name the server wrote for the request (`label`, else `title`). Never
 * another language's entry from `labels`: a bag fetched before a language switch still shows the
 * new page's language when the server sent it, and otherwise the request's own.
 */
export function shopperLabel(row: ShopperLabelled | null | undefined, locale: string | null | undefined): string {
  if (!row) return "";
  const entries = Object.entries(row.labels ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim() !== "",
  );
  const want = normalizeLocale(locale);
  if (want) {
    const exact = entries.find(([code]) => normalizeLocale(code) === want);
    if (exact) return exact[1].trim();
    const base = baseLanguage(want);
    const sameBase = entries.find(([code]) => baseLanguage(code) === base);
    if (sameBase) return sameBase[1].trim();
  }
  return row.label?.trim() || row.title?.trim() || "";
}
