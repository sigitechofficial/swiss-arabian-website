import type { ReactNode } from "react";
import { taxSummary } from "@/features/cart/utils/taxSummary";
import type { MoneySummaryRow } from "@/features/promotions/utils/moneySummaryRows";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilMoney } from "../commerce/shared";
import type { SummaryTotalRow } from "./CheckoutParts";

/**
 * Sapil's words and style for the shared money rows (`moneySummaryRows`, UAE-G1079): the rows and
 * their order are the shared rule's; this only labels them for the bag, checkout or an order. Sapil
 * shows one big figure under the rows (the "grand" line): what is paid on the bag and checkout, the
 * order total on an order page (its tenders follow it there).
 */
export type SapilSummarySurface = "bag" | "checkout" | "order";

export type SapilSummaryRows = {
  /** Rows above the big figure. */
  rows: SummaryTotalRow[];
  /** Rows under it: an order's tenders and what the payment method collected. */
  after: SummaryTotalRow[];
  /** The big figure's amount: what is paid (bag, checkout) or the order total (order). */
  grand: number | null;
  /** A note under the totals when prices already include tax ("Includes ⃃12.34 VAT"). */
  taxIncludedNote: string | undefined;
};

export function toSapilSummaryRows(
  rows: MoneySummaryRow[],
  ctx: {
    surface: SapilSummarySurface;
    t: SapilTranslator;
    money: SapilMoney;
    currency: string | null;
    locale: string;
    /** The order's payment method, labelling what it collected. */
    paymentLabel?: ReactNode;
    /** "Total savings" in the page's language (the shop's shared word, `useSapilSavings`). */
    savingsLabel?: ReactNode;
    /**
     * The goods after discounts as the server worked them out (`merchandiseNetEstimate`, D83): when
     * below the subtotal, the subtotal reads "<s>⃃316</s> ⃃274" as in the drawer (owner 2026-12-14).
     */
    subtotalNet?: number | null;
  },
): SapilSummaryRows {
  const { surface, t, money, currency, locale } = ctx;
  const order = surface === "order";
  const word = {
    subtotal: order ? t("account.odSubtotal") : surface === "bag" ? t("bag.subtotal") : t("checkout.subtotal"),
    discount: order ? t("account.odDiscount") : surface === "bag" ? t("bag.discount") : t("checkout.discount"),
    total: order ? t("account.odTotal") : t("checkout.total"),
    free: order ? t("account.odFree") : surface === "bag" ? t("bag.deliveryFree") : t("checkout.deliveryFree"),
    giftCard: (code: string) => (order || !code ? t("account.odPaidGiftCard") : t("checkout.giftCard", { code })),
    points: (points: number | null) => (order || points == null ? t("account.odPaidPoints") : t("checkout.rewardPoints", { points })),
    rounding: order ? t("account.odRounding") : t("checkout.rounding"),
  };
  const deliveryLabel = (estimated: boolean) =>
    order ? t("account.odDelivery") : surface === "bag" ? (estimated ? t("bag.deliveryStandard") : t("bag.delivery")) : t("checkout.delivery");

  const above: SummaryTotalRow[] = [];
  const after: SummaryTotalRow[] = [];
  let grand: number | null = null;
  let taxIncludedNote: string | undefined;
  let pastTotal = false;
  const push = (row: SummaryTotalRow) => (pastTotal && order ? after : above).push(row);

  for (const row of rows) {
    switch (row.kind) {
      case "subtotal":
        push(
          ctx.subtotalNet != null && ctx.subtotalNet < row.amount
            ? { key: "sub", label: word.subtotal, value: money(ctx.subtotalNet, currency), was: money(row.amount, currency) }
            : { key: "sub", label: word.subtotal, value: money(row.amount, currency) },
        );
        break;
      case "discount":
        push({ key: "disc", label: word.discount, sub: row.couponCode ?? undefined, value: `−${money(row.amount, currency)}`, tone: "save" });
        break;
      case "shipping":
        push({
          key: "ship",
          label: deliveryLabel(row.estimated),
          value:
            row.state === "charged"
              ? money(row.amount, currency)
              : row.state === "free"
                ? word.free
                : row.state === "unavailable"
                  ? t("checkout.deliveryUnavailable")
                  : t("bag.deliveryAtCheckout"),
        });
        break;
      case "shippingDiscount":
        push({ key: "shipdisc", label: t("checkout.deliveryDiscount"), value: `−${money(row.amount, currency)}`, tone: "save" });
        break;
      case "tax": {
        const tax = taxSummary({ ...row.tax, taxLabel: row.tax.taxLabel ?? undefined }, row.tax.amount, locale, t("account.odTax"));
        if (tax?.kind === "ADDED") push({ key: "tax", label: tax.name, value: money(tax.amount, currency) });
        if (tax?.kind === "INCLUDED") {
          taxIncludedNote = t("account.odTaxIncludedLabel", { amount: money(tax.amount, currency), label: tax.name });
        }
        break;
      }
      case "freeGift":
        // Sapil shows free gifts as their own lines next to the products, not as money rows.
        break;
      case "total":
        if (order) {
          grand = row.amount;
          pastTotal = true;
        } else if (row.final) {
          grand = row.amount;
        } else {
          push({ key: "total", label: word.total, value: money(row.amount, currency) });
        }
        break;
      case "loyalty":
        push({ key: "points", label: word.points(row.points), value: `−${money(row.amount, row.currency || currency)}`, tone: "save" });
        break;
      case "giftCard":
        push({ key: `gc-${row.key}`, label: word.giftCard(row.maskedCode ?? ""), value: `−${money(row.amount, row.currency || currency)}`, tone: "save" });
        break;
      case "storeCredit":
        push({ key: "store-credit", label: t("account.odPaidStoreCredit"), value: `−${money(row.amount, currency)}`, tone: "save" });
        break;
      case "exchangeCredit":
        push({ key: "exchange-credit", label: t("account.odExchangeCredit"), value: `−${money(row.amount, currency)}`, tone: "save" });
        break;
      case "rounding":
        push({ key: "rounding", label: word.rounding, value: `−${money(row.amount, currency)}` });
        break;
      case "cancelledRefund":
        push({ key: "cancelled-refund", label: t("account.odCancelledRefund"), value: money(row.amount, currency) });
        break;
      case "amountDue":
        // A gift card, points or credit paid everything: no payment method took anything, so it gets no
        // line of its own ("Paid by gift card 0" under "Paid by gift card −230"), as on Swiss Arabian.
        if (order) {
          if (row.amount > 0) push({ key: "charged", label: ctx.paymentLabel ?? word.total, value: money(row.amount, currency) });
        } else grand = row.amount;
        break;
      case "savings":
        if (ctx.savingsLabel) push({ key: "savings", label: ctx.savingsLabel, value: money(row.amount, currency), tone: "save" });
        break;
    }
  }
  return { rows: above, after, grand, taxIncludedNote };
}
