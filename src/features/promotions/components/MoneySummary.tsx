"use client";

import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { TaxSummaryRow } from "@/features/cart/components/TaxSummaryRow";
import type { GiftCardTender } from "../types/promotions";
import { cartTotalsLine } from "@/styles/cartChrome";
import { checkoutTotalsLine } from "@/styles/checkoutChrome";
import { BusyAmount } from "@/components/ui/BusyContent";

export function MoneySummary({
  className,
  currency,
  subtotal,
  discount,
  shipping = null,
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
  freeGifts = [],
  surface,
  busy = false,
  offersListed = false,
  totalSavings = 0,
}: {
  className: string;
  currency: string | null;
  /** The bag is being updated (QA-72): the totals keep their figures with a moving sweep. */
  busy?: boolean;
  /** Each offer is already a row right above (checkout): no second "Discount" row with their sum. */
  offersListed?: boolean;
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
  /** The delivery row's name (the bag's "Standard delivery" estimate); default "Shipping". */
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
  const showPayable =
    amountPayable != null &&
    Number.isFinite(amountPayable) &&
    amountPayable !== total;

  return (
    <dl className={className}>
      <div>
        <dt>{t("orders.subtotal")}</dt>
        <dd dir="ltr">{formatMoney(subtotal, currency)}</dd>
      </div>
      {discount > 0 && !offersListed ? (
        <div>
          <dt>{t("orders.discount")}</dt>
          <dd dir="ltr">−{formatMoney(discount, currency)}</dd>
        </div>
      ) : null}
      {shipping != null ? (
        <div>
          <dt>{shippingLabel ?? t("orders.shipping")}</dt>
          <dd dir="ltr">
            {shipping === 0 ? t("orders.free") : formatMoney(shipping, currency)}
          </dd>
        </div>
      ) : null}
      {shippingDiscount > 0 ? (
        <div>
          <dt>{t("promotions.summary.shippingDiscount")}</dt>
          <dd dir="ltr">−{formatMoney(shippingDiscount, currency)}</dd>
        </div>
      ) : null}
      <TaxSummaryRow display={{ pricesIncludeTax: taxIncluded, taxLabel, taxLabels }} amount={tax} currency={currency} />
      {freeGifts.map((gift, index) => (
        <div key={`${gift.name}-${index}`}>
          <dt>{t("checkout.confirmation.freeGift")}</dt>
          <dd dir="ltr">
            {gift.name}
            {gift.quantity > 1 ? ` ×${gift.quantity}` : ""}{" "}
            {formatMoney(0, currency)}
          </dd>
        </div>
      ))}
      <div className={totalsLine}>
        <dt>{t("orders.total")}</dt>
        <dd dir="ltr">
          <BusyAmount amount={total} currency={currency} busy={busy} />
        </dd>
      </div>
      {loyalty && loyalty.points > 0 ? (
        <div>
          <dt>{t("loyalty.redeem.title")}</dt>
          <dd dir="ltr">
            −{formatMoney(loyalty.amount, loyalty.currency || currency)}
          </dd>
        </div>
      ) : null}
      {giftCards.map((card, index) => {
        const amount = Number(card.amount);
        if (!(amount > 0)) return null;
        return (
          <div key={card.usageId ?? card.maskedCode ?? index}>
            <dt>
              {card.maskedCode
                ? t("promotions.summary.giftCardCode", { code: card.maskedCode })
                : t("promotions.giftCard.label")}
            </dt>
            <dd dir="ltr">
              −{formatMoney(amount, card.currencyCode || currency)}
            </dd>
          </div>
        );
      })}
      {showPayable && payableRounding != null && payableRounding < 0 ? (
        <div>
          <dt>{t("promotions.summary.rounding")}</dt>
          <dd dir="ltr">−{formatMoney(Math.abs(payableRounding), currency)}</dd>
        </div>
      ) : null}
      {showPayable ? (
        <div className={totalsLine}>
          <dt>{t("promotions.summary.amountDue")}</dt>
          <dd dir="ltr">
            <BusyAmount amount={amountPayable} currency={currency} busy={busy} />
          </dd>
        </div>
      ) : null}
      {totalSavings > 0 ? (
        <div className="text-caption font-semibold text-[var(--ink-2)]">
          <dt>{t("promotions.totalSavings")}</dt>
          <dd dir="ltr">{formatMoney(totalSavings, currency)}</dd>
        </div>
      ) : null}
    </dl>
  );
}
