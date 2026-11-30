/**
 * The card scheme's own name for a provider brand code ("visa" → "Visa"). Scheme names are proper
 * names, shown as the scheme writes them in every language; an unknown code is shown as stored.
 */
const CARD_SCHEMES: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  american_express: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
  cartes_bancaires: "Cartes Bancaires",
  mada: "mada",
};

export function cardSchemeName(brand: string | null | undefined): string | null {
  const code = brand?.trim();
  if (!code) return null;
  return CARD_SCHEMES[code.toLowerCase()] ?? code;
}

/** "•••• 4242" from the last four digits; null unless there are exactly four. */
export function maskedCardDigits(last4: string | null | undefined): string | null {
  const digits = (last4 ?? "").replace(/\D/g, "");
  return digits.length === 4 ? `•••• ${digits}` : null;
}
