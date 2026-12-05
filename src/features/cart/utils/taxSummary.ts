import { nameInLanguage } from "@/lib/i18n/nameByLanguage";
import type { StorefrontTaxDisplay } from "../types/cart";

/**
 * The tax row of a money summary, for both brands' bag, checkout, payment, confirmation and
 * order pages (UAE-G451). Everything comes from the tax display the server priced the bag,
 * checkout or order with (`taxDisplay`): the market's label in the page's language and whether
 * prices already include it. The website never words the label itself, never shows tax as added
 * in a market whose prices include it, and never works it out from the totals.
 */
export type TaxSummary = {
  /** INCLUDED: already inside the total, shown as a note. ADDED: a row that adds to the total. */
  kind: "INCLUDED" | "ADDED";
  /** The market's label in the page's language ("VAT", "ضريبة القيمة المضافة", "GST"). */
  name: string;
  amount: number;
};

type TaxDisplayLike = Pick<StorefrontTaxDisplay, "pricesIncludeTax" | "taxLabel" | "taxLabels">;

/**
 * Null when there is no tax to show (no amount, or no tax display from the server).
 * `wordedTax` is the brand's own word for VAT in the page's language, for an answer whose
 * policy has no label (the server always sends one; the word is never English on an Arabic page).
 */
export function taxSummary(
  display: Partial<TaxDisplayLike> | null | undefined,
  amount: number | string | null | undefined,
  locale: string | null | undefined,
  wordedTax: string,
): TaxSummary | null {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!display || value == null || !Number.isFinite(value) || value <= 0) return null;
  const name = nameInLanguage(display.taxLabels, locale, display.taxLabel) || wordedTax;
  return { kind: display.pricesIncludeTax === true ? "INCLUDED" : "ADDED", name, amount: value };
}
