"use client";

import { formatMoney } from "@/lib/format/money";
import { BusySweep } from "@/components/ui/BusyContent";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import type { StorefrontTaxDisplay } from "../types/cart";
import { taxSummary } from "../utils/taxSummary";

/**
 * The tax row of a Swiss Arabian money summary (bag, checkout, payment, confirmation, order
 * page), read from the server's tax display (UAE-G451): "Includes VAT" when prices include it,
 * the market's label when it is added, nothing when there is no tax.
 */
export function TaxSummaryRow({
  display,
  amount,
  currency,
  busy = false,
}: {
  display: Partial<Pick<StorefrontTaxDisplay, "pricesIncludeTax" | "taxLabel" | "taxLabels">> | null | undefined;
  amount: number | string | null | undefined;
  currency: string | null;
  /** The totals are being worked out again: the figure keeps its value under the sweep. */
  busy?: boolean;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const row = taxSummary(display, amount, locale, t("promotions.summary.vat"));
  if (!row) return null;
  return (
    <div data-tax-row={row.kind}>
      <dt>{row.kind === "INCLUDED" ? t("promotions.summary.taxIncluded", { tax: row.name }) : row.name}</dt>
      <dd dir="ltr">
        {busy ? (
          <span className="relative inline-block overflow-hidden tabular-nums" data-busy-figure>
            {formatMoney(row.amount, currency)}
            <BusySweep />
          </span>
        ) : (
          formatMoney(row.amount, currency)
        )}
      </dd>
    </div>
  );
}
