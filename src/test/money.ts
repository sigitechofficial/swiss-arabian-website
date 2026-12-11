import { DIRHAM_SIGN, SAUDI_RIYAL_SIGN } from "@/lib/format/money";

/**
 * A dirham amount as `formatMoney` writes it (UAE-G900): the dirham sign directly before the
 * number, inside a left-to-right isolate (invisible), e.g. `aed("250.00")`. For test expectations.
 */
export function aed(number: string): string {
  return `\u2066${DIRHAM_SIGN}${grouped(number)}\u2069`;
}

/** `aed(number)` as regular-expression source, to match it inside longer text. */
export function aedSource(number: string): string {
  return aed(number).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches a dirham amount anywhere in a text (`getByText(aedPattern("100.00"))`). */
export function aedPattern(number: string): RegExp {
  return new RegExp(aedSource(number));
}

/**
 * A Saudi riyal amount as `formatMoney` writes it (UAE-G900): the riyal sign, a no-break space and the
 * number, inside a left-to-right isolate (invisible), e.g. `sar("75.00")`.
 */
export function sar(number: string): string {
  return `\u2066${SAUDI_RIYAL_SIGN}\u00A0${grouped(number)}\u2069`;
}

/**
 * `sar(number)` as Testing Library reads it from the page: its default normalizer turns the no-break
 * space into a plain one. For `getByText` and friends.
 */
export function sarText(number: string): string {
  return sar(number).replace("\u00A0", " ");
}

/** "1000.00" → "1,000.00": the house style groups thousands (2026-12-11), so expectations do too. */
function grouped(number: string): string {
  const [whole, decimals] = number.split(".");
  const sign = whole.startsWith("-") ? "-" : "";
  const digits = (sign ? whole.slice(1) : whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals == null ? `${sign}${digits}` : `${sign}${digits}.${decimals}`;
}
