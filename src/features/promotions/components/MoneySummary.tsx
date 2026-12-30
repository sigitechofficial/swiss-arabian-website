"use client";

import { WasAmount } from "./WasAmount";
import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TaxSummaryRow } from "@/features/cart/components/TaxSummaryRow";
import type { GiftCardTender } from "../types/promotions";
import { cartTotalsLine } from "@/styles/cartChrome";
import { checkoutTotalsLine } from "@/styles/checkoutChrome";
import { BusyAmount, BusySweep } from "@/components/ui/BusyContent";
import { moneySummaryRows } from "../utils/moneySummaryRows";

/**
 * While the totals are worked out again (a bag change at checkout, QA-72) every figure keeps its
 * last value under the moving sweep, not faded: the shopper sees it is being recalculated.
 */
function Shimmer({ busy, children }: { busy: boolean; children: ReactNode }) {
  if (!busy) return <>{children}</>;
  return (
    <span className="relative inline-block overflow-clip tabular-nums" data-busy-figure>
      {children}
      <BusySweep />
    </span>
  );
}

export function MoneySummary({
  className,
  currency,
  subtotal,
  discount,
  shipping = null,
  shippingUnavailable = false,
  shippingLabel,
  shippingDiscount,
  tax = 0,
  taxLabel,
  taxLabels,
  taxIncluded = false,
  total,
  amountPayable,
  payableRounding = null,
  loyalty = null,
  giftCards = [],
  storeCredit = 0,
  freeGifts = [],
  surface,
  busy = false,
  offersListed = false,
  deliveryOffersListed = false,
  totalSavings = 0,
  deliveryListFee = null,
}: {
  className: string;
  currency: string | null;
  /** The bag is being updated (QA-72): the totals keep their figures with a moving sweep. */
  busy?: boolean;
  /** Each offer is already a row right above (checkout): no second "Discount" row with their sum. */
  offersListed?: boolean;
  /** The delivery offers are listed above too: delivery reads its net, no second row (D137). */
  deliveryOffersListed?: boolean;
  /**
   * The offers' saving on the bag: the sum of the lines' offer tags (QA-85). Shown under the total
   * so the shopper can add it up from the lines; free items and sale prices are not counted (the
   * owner's Tom Ford reference).
   */
  totalSavings?: number;
  subtotal: number;
  discount: number;
  /** Omit the row when delivery is not part of this total. */
  shipping?: number | null;
  /** The method's own fee before free delivery (server): struck out beside what is charged. */
  deliveryListFee?: number | null;
  /** The delivery row's name (the bag's "Standard delivery" estimate); default "Shipping". */
  /** No delivery option exists for this address. */
  shippingUnavailable?: boolean;
  shippingLabel?: string;
  shippingDiscount: number;
  tax?: number;
  /** Market tax label (from the market tax policy), in the answer's language. */
  taxLabel?: string;
  /** The label in every language (`{ en, ar, … }`); the page's language wins. */
  taxLabels?: Readonly<Record<string, string>> | null;
  /** True when prices already include the tax: the row is informational, not added. */
  taxIncluded?: boolean;
  total: number;
  amountPayable?: number | null;
  /**
   * The server's payable rounding (negative, e.g. −0.005 KWD): the amount due is the rest
   * rounded down to the market's step. Shown just before the amount due.
   */
  payableRounding?: number | null;
  /** Server loyalty tender. Shown after Total and before gift cards. */
  loyalty?: { points: number; amount: number; currency?: string | null } | null;
  giftCards?: GiftCardTender[];
  /** Paid from the shopper's store credit, after the gift cards. */
  storeCredit?: number;
  /** Display-only awarded gifts. Not added to subtotal, discount, or total. */
  freeGifts?: { name: string; quantity: number }[];
  /** Checkout rows use the summary total rule. Cart is the default. */
  surface?: "cart" | "checkout";
}) {
  const t = useShopCopy();
  const checkout = surface
    ? surface === "checkout"
    : className.includes("checkout");
  const totalsLine = checkout ? checkoutTotalsLine : cartTotalsLine;
  // Which rows, in which order: the one rule for both brands (UAE-G1079).
  const rows = moneySummaryRows({
    subtotal,
    discount,
    offersListed,
    deliveryOffersListed,
    // Here a missing delivery figure means delivery is not part of this total: no row.
    shipping: shipping == null ? undefined : shipping,
    shippingUnavailable,
    shippingDiscount,
    deliveryListFee,
    tax: { amount: tax, pricesIncludeTax: taxIncluded, taxLabel, taxLabels },
    freeGifts,
    total,
    loyalty,
    giftCards: giftCards.map((card, index) => ({
      key: card.usageId ?? card.maskedCode ?? String(index),
      maskedCode: card.maskedCode ?? null,
      amount: Number(card.amount),
      currency: card.currencyCode ?? null,
    })),
    storeCredit,
    payableRounding,
    amountPayable,
    totalSavings,
  });

  return (
    <dl className={className}>
      {rows.map((row, index) => {
        switch (row.kind) {
          case "subtotal":
            return (
              <div key="subtotal">
                <dt>{t("orders.subtotal")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
          case "discount":
            return (
              <div key="discount">
                <dt>{t("orders.discount")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
          case "shipping":
            return (
              <div key="shipping">
                <dt>{shippingLabel ?? t("orders.shipping")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>{row.was != null ? <WasAmount>{formatMoney(row.was, currency)}</WasAmount> : null}{row.state === "charged" ? formatMoney(row.amount ?? 0, currency) : t(row.state === "unavailable" ? "checkout.summary.deliveryUnavailable" : "orders.free")}</Shimmer></dd>
              </div>
            );
          case "shippingDiscount":
            return (
              <div key="shippingDiscount">
                <dt>{t("promotions.summary.shippingDiscount")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
          case "tax":
            return (
              <TaxSummaryRow
                key="tax"
                display={{ pricesIncludeTax: row.tax.pricesIncludeTax, taxLabel: row.tax.taxLabel ?? undefined, taxLabels: row.tax.taxLabels }}
                amount={row.tax.amount}
                currency={currency}
                busy={busy}
              />
            );
          case "freeGift":
            return (
              <div key={`gift-${row.name}-${index}`}>
                <dt>{t("checkout.confirmation.freeGift")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>
                  {row.name}
                  {row.quantity > 1 ? ` ×${row.quantity}` : ""} {formatMoney(0, currency)}
                </Shimmer></dd>
              </div>
            );
          case "total":
            return (
              <div key="total" className={totalsLine}>
                <dt>{t("orders.total")}</dt>
                <dd dir="ltr">
                  <BusyAmount amount={row.amount} currency={currency} busy={busy} />
                </dd>
              </div>
            );
          case "loyalty":
            return (
              <div key="loyalty">
                <dt>{t("loyalty.redeem.title")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, row.currency || currency)}</Shimmer></dd>
              </div>
            );
          case "giftCard":
            return (
              <div key={`gc-${row.key}`}>
                <dt>
                  {row.maskedCode ? t("promotions.summary.giftCardCode", { code: row.maskedCode }) : t("promotions.giftCard.label")}
                </dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, row.currency || currency)}</Shimmer></dd>
              </div>
            );
          case "storeCredit":
            return (
              <div key="storeCredit">
                <dt>{t("storeCredit.title")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
          case "rounding":
            return (
              <div key="rounding">
                <dt>{t("promotions.summary.rounding")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>−{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
          case "amountDue":
            return (
              <div key="amountDue" className={totalsLine}>
                <dt>{t("promotions.summary.amountDue")}</dt>
                <dd dir="ltr">
                  <BusyAmount amount={row.amount} currency={currency} busy={busy} />
                </dd>
              </div>
            );
          case "savings":
            return (
              <div key="savings" className="text-caption font-semibold text-[var(--ink-2)]">
                <dt>{t("promotions.totalSavings")}</dt>
                <dd dir="ltr"><Shimmer busy={busy}>{formatMoney(row.amount, currency)}</Shimmer></dd>
              </div>
            );
        }
      })}
    </dl>
  );
}
