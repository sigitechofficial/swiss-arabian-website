import type { PaymentMethodOption } from "../types/checkout";

/**
 * D218: the cards a payment method takes, as the market's admin set them (Admin > Payments), sent
 * with the method as scheme codes. Checkout's line ("Visa, Mastercard, Amex, Jaywan") and card marks
 * come only from here: no card list is written in checkout code (each gateway and market differs).
 */

/** The scheme's own name: a brand name, written the same in every language. */
export const CARD_BRAND_NAMES: Readonly<Record<string, string>> = {
  VISA: "Visa",
  MASTERCARD: "Mastercard",
  AMEX: "Amex",
  JAYWAN: "Jaywan",
  MADA: "mada",
  OMANNET: "OmanNet",
  MAESTRO: "Maestro",
  JCB: "JCB",
  UNIONPAY: "UnionPay",
  DISCOVER: "Discover",
  DINERS: "Diners Club",
};

/** The method's cards as codes, each once, in the admin's order (none for a method without them). */
export function acceptedCardBrands(
  method: Pick<PaymentMethodOption, "acceptedCardBrands"> | null | undefined,
): string[] {
  const out: string[] = [];
  for (const value of method?.acceptedCardBrands ?? []) {
    const code = typeof value === "string" ? value.trim().toUpperCase() : "";
    if (code && !out.includes(code)) out.push(code);
  }
  return out;
}

/** A scheme's name; a code this website does not know yet is shown as sent. */
export function cardBrandName(code: string): string {
  return CARD_BRAND_NAMES[code] ?? code;
}

/**
 * "Visa, Mastercard, Amex, Jaywan": the method's cards in one line, "" when it lists none. A brand
 * may name them in its own words (`nameOf`) and join them with its language's comma.
 */
export function acceptedCardsLine(
  method: Pick<PaymentMethodOption, "acceptedCardBrands"> | null | undefined,
  nameOf: (code: string) => string = cardBrandName,
  separator = ", ",
): string {
  return acceptedCardBrands(method).map(nameOf).join(separator);
}
