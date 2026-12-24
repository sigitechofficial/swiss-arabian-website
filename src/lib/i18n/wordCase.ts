/** Short forms that stay in capitals inside a text typed all in capitals. */
const SHORT_FORMS = new Set(["UAE", "KSA", "GCC", "USA", "UK", "EU", "EDP", "EDT", "ML", "FAQ", "VIP", "II", "III", "IV"]);

/**
 * Text typed all in capitals in the admin, Shopify or D365, with only the first letter of each word
 * kept in capitals ("SHAGHAF OUD" → "Shaghaf Oud"; Swiss Arabian, 2026-12-24). CSS cannot do it:
 * `capitalize` never lowers a letter. Text with any lower-case letter is shown as typed, so names
 * written on purpose keep their form; a script without capitals (Arabic) has nothing to change.
 */
export function titleWords(text: string): string {
  if (!/\p{Lu}/u.test(text) || /\p{Ll}/u.test(text)) return text;
  // A stock code ("SA-OUD-12") shown where a product has no name is not words.
  if (/\d/.test(text) && !/\s/.test(text.trim())) return text;
  return text.replace(/[\p{L}\p{M}'’]+/gu, (word) =>
    SHORT_FORMS.has(word) ? word : word.charAt(0) + word.slice(1).toLowerCase(),
  );
}
