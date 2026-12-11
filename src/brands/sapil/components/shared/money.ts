import { formatMoney, formatMoneyParts, type MoneyFormatOptions, type MoneyParts } from "@/lib/format/money";

/**
 * Sapil prices are written like every price on the platform (`@/lib/format/money`): the shared house
 * style in every page language, dirhams and riyals with their signs ("⃃63", "KWD 10.120"). The owner
 * chose one format over English-only code-first and Arabic `Intl` styles (2026-12-11, Sapil plan
 * decision 3): no language test. Sapil's own touch, in every language: no ".00" on whole amounts
 * (v9's "Under 99" price-edit chips); an amount with a fraction keeps all its decimals.
 */
export function sapilMoneyOptions(locale: string): MoneyFormatOptions {
  return { locale, trimWholeAmounts: true };
}

/**
 * Sapil price text for the page's language (see `sapilMoneyOptions`); empty for a missing amount.
 * Without a currency the number is shown alone, as `formatMoney` does — never in a default currency.
 */
export function formatSapilPrice(amount: number | string, currency: string | null | undefined, locale: string): string {
  return formatMoney(amount, currency, sapilMoneyOptions(locale));
}

/** Sapil price split for the grand-total row (`<small>AED</small> 105`); null for a missing amount. */
export function formatSapilPriceParts(
  amount: number | string,
  currency: string | null | undefined,
  locale: string,
): MoneyParts | null {
  return formatMoneyParts(amount, currency, sapilMoneyOptions(locale));
}
