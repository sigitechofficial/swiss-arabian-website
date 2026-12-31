import { localeScript } from "@/lib/i18n/locales";
import type { ProductSummary } from "../types/product";

export type CardWho = "MEN" | "WOMEN" | "UNISEX";
export type CardFacts = { type: string | null; who: CardWho | null; size: string | null };

const TYPE = /^\s*(EDP|EDT|EDC|CPO|EXTRAIT)\b/i;
const FOR = /\bfor\s+(him|her)\b/i;
const SIZE = /(\d+(?:\.\d+)?)\s*(ML|GRAMS?|GRM|GM|G)\s*$/i;
/** The same on a page in another script, where the server writes the unit as the language does: "80 مل", "96 جرام". */
const SIZE_IN_OWN_SCRIPT = /(\p{Nd}+(?:[.,٫]\p{Nd}+)?)\s*((?!\p{Script=Latin})[\p{L}\p{M}]+)\s*$/u;

/**
 * What a card says of the bottle itself, from the product's format ("EDP - For Her - 75ML") and who it is
 * for. A part the shop's data does not have, or that reads as something else ("GHARNN"), is left out:
 * nothing is guessed.
 */
export function cardFacts({ formatLabel, targetGender }: Pick<ProductSummary, "formatLabel" | "targetGender">): CardFacts {
  const label = formatLabel ?? "";
  const type = label.match(TYPE)?.[1];
  const said = label.match(FOR)?.[1].toLowerCase();
  const size = label.match(SIZE);
  return {
    // The short forms in capitals; "Extrait" as the product has it.
    type: type ? (type.length === 3 ? type.toUpperCase() : type) : null,
    who: targetGender ?? (said === "him" ? "MEN" : said === "her" ? "WOMEN" : null),
    size: size ? (Number(size[1]) > 0 ? `${size[1]}${/^ml$/i.test(size[2]) ? "ML" : "G"}` : null) : sizeInOwnScript(label),
  };
}

/** The message for who a bottle is for, as the cards say it. */
export const CARD_WHO_KEY = { MEN: "card.for.men", WOMEN: "card.for.women", UNISEX: "card.for.unisex" } as const;

/**
 * The product page's line under the name, built as the cards build theirs: "EDP · Men · 100ML" (owner,
 * 2026-12-31: one source, not the typed "EDP - For Him - 100ML"). Null when the fields cannot say it: a set
 * of several bottles ("50 ML + 12 ML") or a label with nothing to read; the page then shows the typed text.
 */
export function productFactsLine(
  product: Pick<ProductSummary, "formatLabel" | "targetGender">,
  translate: (key: (typeof CARD_WHO_KEY)[CardWho]) => string,
  locale: string | null | undefined,
): string | null {
  if (/\+/.test(product.formatLabel ?? "")) return null;
  const { type, who, size } = cardFacts(product);
  if (!type && !size) return null;
  const words = [type, who && translate(CARD_WHO_KEY[who]), size && sizeInPageLanguage(size, locale)];
  return words.filter(Boolean).join(" · ");
}

/** As the shop itself writes it, where that is not the platform's word (the server's `size-in-language`). */
const HOUSE_STYLE: Record<string, Partial<Record<"milliliter" | "gram", string>>> = { ar: { milliliter: "مل" } };

/**
 * A size in the page's language: "100ML" is "100 مل" on an Arabic page. The server writes it so when the size stands alone; a
 * format with words of its own ("EDP - For Men - 100ML") it leaves as typed, and the card shows only its size.
 */
export function sizeInPageLanguage(size: string, locale: string | null | undefined): string {
  const [, amount, unit] = size.match(/^(\d+(?:\.\d+)?)(ML|G)$/) ?? [];
  const script = localeScript(locale);
  if (!amount || !locale || !script || script === "Latn") return size;
  const name = unit === "ML" ? "milliliter" : "gram";
  const word =
    HOUSE_STYLE[locale.split("-")[0].toLowerCase()]?.[name] ??
    new Intl.NumberFormat(locale, { style: "unit", unit: name }).formatToParts(Number(amount)).find((part) => part.type === "unit")?.value;
  return word ? `${amount} ${word}` : size;
}

function sizeInOwnScript(label: string): string | null {
  const [, amount, unit] = label.match(SIZE_IN_OWN_SCRIPT) ?? [];
  return amount && /[^0٠.,٫]/.test(amount) ? `${amount} ${unit}` : null;
}
