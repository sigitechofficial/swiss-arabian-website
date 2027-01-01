"use client";

import { Fragment, type ReactNode } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TaxSummaryRow } from "@/features/cart/components/TaxSummaryRow";
import type { OrderAppliedOffer } from "@/features/promotions/components/OrderAppliedOffers";
import { moneySummaryRows, offersCoverDiscount } from "@/features/promotions/utils/moneySummaryRows";

type OrderMoney = {
  subtotal: string;
  discount: string;
  shipping: string;
  tax: string;
  total: string;
  giftCardApplied?: string | null;
  loyaltyApplied?: string | null;
  storeCreditApplied?: string | null;
  exchangeCreditApplied?: string | null;
  amountPayable?: string | null;
  payableRounding?: string | null;
};

type TaxDisplay = {
  pricesIncludeTax?: boolean | null;
  taxLabel?: string | null;
  taxLabels?: Readonly<Record<string, string>> | null;
} | null | undefined;

/** What the order's listed offers take off (the rows `OrderAppliedOffers` shows). */
export function listedOrderOfferSaving(offers: readonly OrderAppliedOffer[] | null | undefined): number {
  return (offers ?? [])
    .filter((offer) => offer.level !== "SHIPPING" && Number(offer.amount) > 0)
    .reduce((sum, offer) => sum + Number(offer.amount), 0);
}

/**
 * An order's money rows on Swiss Arabian (confirmation and account order page), by the one rule for
 * every summary of both brands (UAE-G1079). Before this the order page left out the gift card,
 * points, rounding and what the payment method collected (D82: "Total ⃃306" for an order that
 * charged ⃃256), and listed the offers' saving twice ("Discount" plus each offer, AUD-05).
 *
 * Renders `<div>` rows for the caller's `<dl>`. `beforeTotal` sits right above the total (gift
 * notes, the order's own offers).
 */
export function OrderMoneyRows({
  totals,
  taxDisplay,
  currency,
  paymentLabel,
  listedOffers,
  hasCancelledItems,
  beforeTotal,
  totalClassName,
  saveClassName,
}: {
  totals: OrderMoney;
  taxDisplay: TaxDisplay;
  currency: string | null;
  /** The payment method, labelling what it collected when gift card / points paid part. */
  paymentLabel: ReactNode;
  /** The order's offers listed one by one above the total: no second "Discount" row for them. */
  listedOffers?: readonly OrderAppliedOffer[] | null;
  /** Some items were cancelled after the order was placed: what goes back for them gets its own row. */
  hasCancelledItems?: boolean;
  beforeTotal?: ReactNode;
  totalClassName?: string;
  saveClassName?: string;
}) {
  const t = useShopCopy();
  const discount = Number(totals.discount);
  const rows = moneySummaryRows({
    subtotal: Number(totals.subtotal),
    discount,
    offersListed: offersCoverDiscount(listedOrderOfferSaving(listedOffers), discount),
    shipping: Number(totals.shipping),
    tax: {
      amount: Number(totals.tax),
      pricesIncludeTax: taxDisplay?.pricesIncludeTax === true,
      taxLabel: taxDisplay?.taxLabel,
      taxLabels: taxDisplay?.taxLabels,
    },
    total: Number(totals.total),
    loyalty: Number(totals.loyaltyApplied ?? 0) > 0 ? { amount: Number(totals.loyaltyApplied) } : null,
    giftCards: Number(totals.giftCardApplied ?? 0) > 0 ? [{ key: "gc", amount: Number(totals.giftCardApplied) }] : [],
    storeCredit: Number(totals.storeCreditApplied ?? 0),
    exchangeCredit: Number(totals.exchangeCreditApplied ?? 0),
    hasCancelledItems,
    payableRounding: totals.payableRounding != null ? Number(totals.payableRounding) : null,
    amountPayable: totals.amountPayable != null ? Number(totals.amountPayable) : null,
  });
  return (
    <>
      {rows.map((row) => {
        switch (row.kind) {
          case "subtotal":
            return (
              <div key="subtotal">
                <dt>{t("orders.subtotal")}</dt>
                <dd dir="ltr">{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "discount":
            return (
              <div key="discount">
                <dt>{t("orders.discount")}</dt>
                <dd dir="ltr" className={saveClassName}>−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "shipping":
            return (
              <div key="shipping">
                <dt>{t("orders.shipping")}</dt>
                <dd dir="ltr">{row.state === "charged" ? formatMoney(row.amount ?? 0, currency) : t("orders.free")}</dd>
              </div>
            );
          case "tax":
            return (
              <TaxSummaryRow
                key="tax"
                display={{ pricesIncludeTax: row.tax.pricesIncludeTax, taxLabel: row.tax.taxLabel ?? undefined, taxLabels: row.tax.taxLabels }}
                amount={row.tax.amount}
                currency={currency}
              />
            );
          case "total":
            return [
              beforeTotal ? <Fragment key="before-total">{beforeTotal}</Fragment> : null,
              <div key="total" className={totalClassName}>
                <dt>{t("orders.total")}</dt>
                <dd dir="ltr">{formatMoney(row.amount, currency)}</dd>
              </div>,
            ];
          case "loyalty":
            return (
              <div key="loyalty">
                <dt>{t("checkout.confirmation.paidPoints")}</dt>
                <dd dir="ltr">−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "giftCard":
            return (
              <div key={`gc-${row.key}`}>
                <dt>{t("checkout.confirmation.paidGiftCard")}</dt>
                <dd dir="ltr">−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "storeCredit":
            return (
              <div key="storeCredit">
                <dt>{t("checkout.confirmation.paidStoreCredit")}</dt>
                <dd dir="ltr">−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "exchangeCredit":
            return (
              <div key="exchangeCredit">
                <dt>{t("orders.exchangeCredit")}</dt>
                <dd dir="ltr">−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "rounding":
            return (
              <div key="rounding">
                <dt>{t("promotions.summary.rounding")}</dt>
                <dd dir="ltr">−{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "cancelledRefund":
            return (
              <div key="cancelledRefund">
                <dt>{t("orders.cancelledItemsRefund")}</dt>
                <dd dir="ltr">{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          case "amountDue":
            // Gift cards or points paid everything: no payment method took anything, so it is not
            // listed (QA 18 Dec: "Credit / Debit Card AED 0.00" under "Paid by gift card").
            if (row.amount <= 0) return null;
            return (
              <div key="amountDue" className={totalClassName}>
                <dt>{paymentLabel}</dt>
                <dd dir="ltr">{formatMoney(row.amount, currency)}</dd>
              </div>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
