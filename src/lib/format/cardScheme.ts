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

/** "•••• 4242" from the last four digits; null unless there are exactly four. For markup that isolates it itself (`CardLabel`). */
export function maskedCardDigits(last4: string | null | undefined): string | null {
  const digits = (last4 ?? "").replace(/\D/g, "");
  return digits.length === 4 ? `•••• ${digits}` : null;
}

/*
 * Direction isolates (Unicode bidi, UAX #9) for card labels written as one string (UAE-G1303). A
 * Latin scheme name beside dots and digits reorders inside an Arabic sentence ("4242Visa ••••");
 * isolated, the name keeps its own direction (FSI), the masked number is always left to right (LRI)
 * and the sentence keeps its order. Invisible to readers and screen readers. The backend's "paid
 * with" labels are built the same way.
 */
const FSI = "\u2068";
const LRI = "\u2066";
const PDI = "\u2069";

/** A name (scheme, wallet) in its own direction, for a label written as one string. */
export function isolatedName(name: string): string {
  return `${FSI}${name}${PDI}`;
}

/** "•••• 4242", always left to right, for a label written as one string; null unless there are four digits. */
export function isolatedCardDigits(last4: string | null | undefined): string | null {
  const masked = maskedCardDigits(last4);
  return masked ? `${LRI}${masked}${PDI}` : null;
}

/** "Visa •••• 4242" as one string, each part isolated; the name alone without digits. */
export function cardLabelText(name: string, last4: string | null | undefined): string {
  const digits = isolatedCardDigits(last4);
  return digits ? `${isolatedName(name)} ${digits}` : name;
}
