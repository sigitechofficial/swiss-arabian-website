import { firstCurrencyCode } from "@/lib/format/money";

/**
 * The currency to show cart amounts in: the cart's own totals, else its lines,
 * else the selected market. Never a fixed currency: a Qatar cart is in QAR, and a
 * cart whose currency is not known yet (null) shows its amounts without one.
 */
export function cartCurrency(input: {
  totalsCurrency?: string | null;
  lines?: ReadonlyArray<{ currency?: string | null }>;
  marketCurrency?: string | null;
}): string | null {
  return firstCurrencyCode(
    input.totalsCurrency,
    ...(input.lines ?? []).map((line) => line.currency),
    input.marketCurrency,
  );
}
