import { formatMoney } from "@/lib/format/money";

/**
 * A recommended product's price, drawn like every other price on the site (QA-111): its `amount`
 * (the API's decimal string) in the market's currency, with the currency's sign. The API's `price`
 * text is written in the page language's order ("160.00 AED" in Arabic) and is never parsed.
 * No amount or no currency: no price.
 */
export function itemPrice(
  item: { amount?: string | null },
  currency: string | null | undefined,
): string | null {
  const amount = Number(item.amount ?? "");
  if (!item.amount || !Number.isFinite(amount) || !currency) return null;
  return formatMoney(amount, currency) || null;
}
