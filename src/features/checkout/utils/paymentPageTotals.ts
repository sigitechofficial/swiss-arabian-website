/** What the payment provider says it will collect (a Stripe session); null until it is known. */
export type ProviderPayable = { amount: number; currency: string } | null | undefined;

/**
 * The order's money on the card payment page: the order's own totals, with what the provider will
 * really collect as the amount due. The gift card, points and store credit rows then explain the gap
 * to the total, by the same rule as every other summary (`moneySummaryRows`).
 *
 * `otherCurrency`: the provider collects in another currency than the order's, so its amount cannot
 * be compared with the total and is shown as a row of its own.
 */
export function paymentPageTotals<T extends { amountPayable?: string | null }>(
  totals: T,
  currency: string | null,
  payable: ProviderPayable,
): { totals: T; otherCurrency: { amount: number; currency: string } | null } {
  if (!payable) return { totals, otherCurrency: null };
  if (payable.currency !== currency) return { totals, otherCurrency: payable };
  return { totals: { ...totals, amountPayable: String(payable.amount) }, otherCurrency: null };
}
