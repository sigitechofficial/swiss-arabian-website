import { tidyCardLabel } from "@/features/checkout/utils/acceptedCards";

/**
 * A card scheme's name: the one the backend's card catalogue sent (`brandName`, "American
 * Express"), else the code's tidy label ("amex" → "Amex") from a backend deployed before UAE-G1230.
 * No name table is kept here. Null without a code.
 */
export function cardSchemeName(
  brand: string | null | undefined,
  name?: string | null,
): string | null {
  const given = name?.trim();
  if (given) return given;
  const code = brand?.trim();
  return code ? tidyCardLabel(code) : null;
}

/** "•••• 4242" from the last four digits; null unless there are exactly four. */
export function maskedCardDigits(last4: string | null | undefined): string | null {
  const digits = (last4 ?? "").replace(/\D/g, "");
  return digits.length === 4 ? `•••• ${digits}` : null;
}
