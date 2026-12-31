/** Short forms that stay in capitals inside a text typed all in capitals. */
const SHORT_FORMS = new Set(["UAE", "KSA", "GCC", "USA", "UK", "EU", "EDP", "EDT", "ML", "FAQ", "VIP", "CPO", "SA", "EG"]);

/** I to XXXIX: "THE COLLECTOR'S EDITION II". */
const ROMAN = /^(?=[IVX])X{0,3}(?:IX|IV|V?I{0,3})$/;
/** A bottle's code in brackets, "(BL)", "(ER8E)", "(R2B/2)" (UAE-G168): it tells bottles of one fragrance apart. */
const BOTTLE_CODE = /^\((?:[A-Z]{1,4}|[A-Z0-9]*\d[A-Z0-9]*(?:\/[A-Z0-9]+)?)\)$/;
/** An amount with its unit, or a number in order: "75ML", "250GM", "1ST". */
const AMOUNT = /^(\d+)(ML|H|GMS?|GRMS?|G|KG|OZ|CM|MM|PCS?|ST|ND|RD|TH)$/i;
/** A unit by itself: "250 GRM". */
const UNIT = /^(?:GMS?|GRMS?|KG|OZ|CM|MM|PCS)$/;
/** An amount somebody wrote small in a name of capitals: "SHAGHAF OUD 3ml". */
const SMALL_AMOUNT = /\b\d+ ?(?:ml|gm|g)\b/g;
/** One word and an amount, "WAFAA-3ML": a name, not a stock code. */
const WORD_AND_AMOUNT = /^\p{L}{3,}-\d+ML$/u;
const PIECES = /\([A-Z0-9/]+\)|[\p{L}\p{M}\d]+(?:['’][\p{L}\p{M}\d]+)*/gu;

const capital = (word: string) => word.charAt(0) + word.slice(1).toLowerCase();

function piece(text: string): string {
  if (text.startsWith('('))
    return BOTTLE_CODE.test(text)
      ? text
      : text.replace(PIECES_INSIDE, (word) => piece(word));
  if (SHORT_FORMS.has(text) || ROMAN.test(text)) return text;
  if (UNIT.test(text)) return text.toLowerCase();
  const amount = AMOUNT.exec(text);
  if (amount)
    return /^(ML|H)$/i.test(amount[2])
      ? text.toUpperCase()
      : text.toLowerCase();
  // Letters and digits together are a code: "EG110".
  if (/\d/.test(text)) return text;
  // "COLLECTOR'S": Collector's; "L'EAU": L'eau, as in the shop.
  return capital(text);
}
const PIECES_INSIDE = /[\p{L}\p{M}\d]+(?:['’][\p{L}\p{M}\d]+)*/gu;

/** A word written all in capitals inside text with small letters ("ORIENTAL Oud"): four letters or more, not a short form. */
const SHOUTED_WORD = /^\p{Lu}{4,}(?:['’]\p{Lu}+)?$/u;

/** Text with small letters: only its words written all in capitals change ("ORIENTAL Oud" → "Oriental Oud"; owner 2026-12-31). */
function mixedWords(text: string): string {
  return text.replace(PIECES, (word) => (SHOUTED_WORD.test(word) && !SHORT_FORMS.has(word) && !ROMAN.test(word) ? capital(word) : word));
}

/**
 * Text typed all in capitals in the admin, Shopify or D365, with only the first letter of each word
 * kept in capitals ("SHAGHAF OUD" → "Shaghaf Oud"; Swiss Arabian, 2026-12-24). CSS cannot do it:
 * `capitalize` never lowers a letter. In text with lower-case letters only the words written all in
 * capitals (four letters or more, not a short form such as UAE or EDP) change ("ORIENTAL Oud" →
 * "Oriental Oud"), so names written on purpose keep their form; a script without capitals (Arabic) has nothing to change. The server writes product
 * names in emails and in the chat by the same rules (src/common/product-name/product-name.ts): change both.
 */
export function titleWords(text: string): string {
  if (!/\p{Lu}/u.test(text)) return text;
  if (/\p{Ll}/u.test(text.replace(SMALL_AMOUNT, ""))) return mixedWords(text);
  // A stock code ("SA-OUD-12") shown where a product has no name is not words.
  if (/\d/.test(text) && !/\s/.test(text.trim()) && !WORD_AND_AMOUNT.test(text.trim())) return text;
  return text.replace(PIECES, piece);
}

/** A product's name: as `titleWords`, and several blanks become one. The emails write it the same way (server: product-name.ts). */
export const productNameWords = (name: string) => titleWords(name.replace(/\s+/g, " ").trim());
