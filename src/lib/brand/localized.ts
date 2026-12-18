/** Text for a locale, falling back to the brand's default locale, then English. */
export function localized(
  text: Readonly<Record<string, string>>,
  locale: string,
  fallbackLocale = "en",
): string {
  const base = locale.split("-")[0];
  return text[locale] ?? text[base] ?? text[fallbackLocale] ?? text.en ?? "";
}
