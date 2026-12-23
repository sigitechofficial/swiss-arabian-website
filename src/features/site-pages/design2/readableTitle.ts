/**
 * A title stored all in capitals ("ONLINE STORE TERMS", imported from Shopify) reads as shouting in
 * Design 2's sentence-case type: it is shown with only its first letter capital. A title written in
 * mixed case is shown exactly as staff wrote it.
 */
export function readableTitle(title: string, locale: string): string {
  const letters = title.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4 || letters !== letters.toLocaleUpperCase(locale) || letters === letters.toLocaleLowerCase(locale)) {
    return title;
  }
  const lower = title.toLocaleLowerCase(locale);
  return lower.charAt(0).toLocaleUpperCase(locale) + lower.slice(1);
}
