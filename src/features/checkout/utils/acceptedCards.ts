import type { PaymentMethodOption } from "../types/checkout";

/**
 * D218 / UAE-G1230: the cards a payment method takes, as the market's admin set them
 * (Admin > Payments). Their names come from the backend's card catalogue, the platform's one table
 * of scheme names ("American Express"), sent with the method as `acceptedCards`. No card name is
 * written in website code, for any brand.
 */

/** A card a method takes, with its name. */
export type AcceptedCard = { code: string; name: string };

type CardsSource = Pick<PaymentMethodOption, "acceptedCardBrands" | "acceptedCards"> | null | undefined;

/**
 * The code's own tidy label ("AMEX" → "Amex", "DINERS" → "Diners"): only for a backend that sends
 * no names yet (deployed before UAE-G1230) or a code its catalogue does not know. Never a table.
 */
export function tidyCardLabel(code: string): string {
  const words = code.trim().toLowerCase().split(/[_\s-]+/).filter(Boolean);
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

/** The method's cards as codes, each once, in the admin's order (none for a method without them). */
export function acceptedCardBrands(method: CardsSource): string[] {
  return acceptedCards(method).map((card) => card.code);
}

/**
 * The method's cards with their names, each once, in the admin's order. The backend's names when it
 * sends them; else each code's tidy label.
 */
export function acceptedCards(method: CardsSource): AcceptedCard[] {
  const named = new Map<string, string>();
  for (const card of method?.acceptedCards ?? []) {
    const code = typeof card?.code === "string" ? card.code.trim().toUpperCase() : "";
    const name = typeof card?.name === "string" ? card.name.trim() : "";
    if (code && name && !named.has(code)) named.set(code, name);
  }
  const codes: string[] = [];
  const source = method?.acceptedCards?.length
    ? method.acceptedCards.map((card) => card?.code)
    : (method?.acceptedCardBrands ?? []);
  for (const value of source) {
    const code = typeof value === "string" ? value.trim().toUpperCase() : "";
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes.map((code) => ({ code, name: named.get(code) ?? tidyCardLabel(code) }));
}

/**
 * "Visa, Mastercard, American Express": the method's cards in one line, joined with the page
 * language's list separator (shared message `checkout.pay.cardSeparator`: "، " in Arabic), the
 * same on every brand; "" when it lists none. A plain separator, not `Intl.ListFormat`: its Arabic
 * unit list glues "و" onto Latin names ("وMastercard").
 */
export function acceptedCardsLine(method: CardsSource, separator: string): string {
  return acceptedCards(method)
    .map((card) => card.name)
    .join(separator);
}
