import { cardSchemeName, maskedCardDigits } from "@/lib/format/cardScheme";

/**
 * The card an order was paid with ("Visa •••• 4242"), for every brand's order pages (D144): it
 * lived inside Swiss Arabian's order view, so Sapil showed only the payment method's name. Null when
 * the order has no card details. `cardWord` names an unknown scheme ("Card").
 */
export function orderCardLabel(
  card: { brand: string | null; brandName?: string | null; last4: string | null } | null | undefined,
  cardWord: string,
): string | null {
  const digits = maskedCardDigits(card?.last4);
  if (!card || !digits) return null;
  return `${cardSchemeName(card.brand, card.brandName) ?? cardWord} ${digits}`;
}
