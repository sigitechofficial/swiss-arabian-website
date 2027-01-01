"use client";

import { giftLineWorth } from "@/features/orders/utils/giftWorth";
import { taxSummary } from "@/features/cart/utils/taxSummary";
import type { ReactNode } from "react";
import { orderProgressStepStates, type CustomerOrderState } from "@/features/orders/utils/orderStatus";
import type { OrderPaymentStage } from "@/features/orders/utils/orderPaymentStage";
import type { Translator } from "@/lib/i18n/messages";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import type { SapilMoney } from "../commerce/shared";
import type { OrderLineView, OrderStep, OrderTotalRow } from "./SapilOrderView";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import { OrderLineOffers, orderLineAmount, orderLinePrices } from "@/features/orders/components/OrderLineOffers";
import { SapilBundlePill, SapilLineOfferTags } from "../bag/SapilOfferTags";
import { distinctSize } from "@/features/cart/utils/distinctSize";
import { moneySummaryRows } from "@/features/promotions/utils/moneySummaryRows";
import { toSapilSummaryRows } from "../checkout/summaryRows";

/**
 * The five delivery steps in Sapil's words; which are done, current or ahead is the shared rule.
 * At Shipped, "On its way to you" would be wrong for two orders: one that is over (not active), as
 * the courier never confirmed delivery (V25), and one whose parcel waits at its pickup point.
 */
export function orderSteps(
  t: SapilTranslator,
  currentStep: number,
  state?: Pick<CustomerOrderState, "active" | "note">,
): OrderStep[] {
  const shippedHint: SapilCopyKey = !state || (state.active && state.note !== "READY_TO_COLLECT")
    ? "account.stepShippedHint"
    : state.active
      ? "account.stepShippedReadyHint"
      : "account.stepShippedClosedHint";
  return orderProgressStepStates(currentStep).map(({ step, state: at }) => ({
    key: step,
    label: t(`account.step${step}` as SapilCopyKey),
    detail:
      step === "Shipped" && at === "current"
        ? t(shippedHint)
        : t(`account.step${step}Hint` as SapilCopyKey),
    state: at,
  }));
}

const PAYMENT_NOTE = {
  received: "account.odPaid",
  approved: "account.odPayApproved",
  atDoor: "account.odPayCash",
  waiting: "account.odPayPending",
  failed: "account.odPayFailed",
} as const satisfies Record<Exclude<OrderPaymentStage, "settled" | "transfer">, SapilCopyKey>;

/** Under the payment method: what is true of the money. Nothing when a gift card, points or credit covered it: the line above says so. */
export function sapilPaymentNote(t: SapilTranslator, shop: Translator, stage: OrderPaymentStage, amount: string): string | null {
  if (stage === "transfer") return shop("orders.bankTransfer.waiting");
  return stage === "settled" ? null : t(PAYMENT_NOTE[stage], { amount });
}

type OrderTaxDisplay = Parameters<typeof taxSummary>[0];

type OrderTotals = {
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
  /** The market's payable rounding (≤ 0): the total was paid rounded down. */
  payableRounding?: string | null;
};

/** The order's frozen money through the one rule for every summary (UAE-G1079). */
export function orderRows(totals: OrderTotals, taxDisplay: OrderTaxDisplay | null | undefined, hasCancelledItems = false) {
  const total = Number(totals.total);
  return moneySummaryRows({
    subtotal: Number(totals.subtotal),
    discount: Number(totals.discount),
    shipping: Number(totals.shipping),
    tax: taxDisplay
      ? {
          amount: Number(totals.tax),
          pricesIncludeTax: taxDisplay.pricesIncludeTax === true,
          taxLabel: taxDisplay.taxLabel,
          taxLabels: taxDisplay.taxLabels,
        }
      : null,
    total,
    loyalty: Number(totals.loyaltyApplied ?? 0) > 0 ? { amount: Number(totals.loyaltyApplied) } : null,
    giftCards: Number(totals.giftCardApplied ?? 0) > 0 ? [{ key: "gc", amount: Number(totals.giftCardApplied) }] : [],
    storeCredit: Number(totals.storeCreditApplied ?? 0),
    exchangeCredit: Number(totals.exchangeCreditApplied ?? 0),
    hasCancelledItems,
    payableRounding: totals.payableRounding != null ? Number(totals.payableRounding) : null,
    amountPayable: totals.amountPayable != null ? Number(totals.amountPayable) : null,
  });
}

/**
 * Gift card and reward points are tenders, not discounts: the total stays the
 * same, but the shopper must see how it was paid, and what the payment method
 * itself collected. Empty when the payment method paid everything.
 */
export function orderTenders(
  t: SapilTranslator,
  money: SapilMoney,
  totals: OrderTotals,
  currency: string,
  paymentLabel: ReactNode,
  taxDisplay?: OrderTaxDisplay | null,
  /** Some items were cancelled after the order was placed: what goes back for them gets its own row. */
  hasCancelledItems = false,
): { rows: OrderTotalRow[]; charged: number | null } {
  const rows = orderRows(totals, taxDisplay, hasCancelledItems);
  const due = rows.find((row) => row.kind === "amountDue");
  if (!due || due.kind !== "amountDue") return { rows: [], charged: null };
  const mapped = toSapilSummaryRows(rows, { surface: "order", t, money, currency, locale: "en", paymentLabel });
  return { rows: mapped.after, charged: due.amount };
}

/**
 * The order's frozen money, as rows. The tax row follows the tax the order was priced with
 * (`taxDisplay`, UAE-G451): the market's label, and a note when prices already include it.
 */
export function orderTotals(
  t: SapilTranslator,
  money: SapilMoney,
  totals: OrderTotals,
  currency: string,
  taxDisplay: OrderTaxDisplay | null | undefined,
  locale: string,
) {
  const mapped = toSapilSummaryRows(orderRows(totals, taxDisplay), { surface: "order", t, money, currency, locale });
  return {
    rows: mapped.rows,
    grandTotal: { label: t("account.odTotal"), value: money(Number(totals.total), currency) },
    vatNote: mapped.taxIncludedNote,
  };
}

type OrderLine = {
  orderLineId: string;
  sku: string;
  productName: string | null;
  variantName: string | null;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
  /** After the offers (older APIs: absent). */
  discountedAmount?: string | null;
  currencyCode: string;
  imageUrl?: string | null;
  isGift?: boolean;
  /** The offer a free gift came from. */
  giftOfferLabel?: string | null;
  /** Cancelled after ordering (cancel some items): shown struck through, not counted. */
  cancelled?: boolean;
};

/**
 * An order's lines as Sapil shows them, with what the bag showed with each product (bundle pill,
 * offer tags, the price before offers struck through) read from the order's frozen `promotions`
 * through the shared order-line pieces, so Sapil and Swiss Arabian order pages match their bags.
 */
export function orderLines(
  t: SapilTranslator,
  money: SapilMoney,
  lines: OrderLine[],
  currency: string,
  promotions: PromotionSnapshotV1 | null | undefined,
  locale: string,
): OrderLineView[] {
  return lines.map((line) => {
    const lineCurrency = line.currencyCode || currency;
    const prices = orderLinePrices(promotions, line, currency);
    const giftWorth = giftLineWorth(line);
    const name = line.productName ?? line.sku;
    const qty = Number.parseInt(line.quantity, 10) || 1;
    const variant = distinctSize(name, line.variantName);
    return {
      key: line.orderLineId,
      name,
      imageSrc: line.imageUrl?.startsWith("http") ? line.imageUrl : undefined,
      meta: [
        line.cancelled ? t("account.odLineCancelled") : null,
        line.isGift ? t("account.odFreeGift") : null,
        variant,
        t("account.odQty", { count: qty }),
      ]
        .filter(Boolean)
        .join(" · "),
      price: line.cancelled ? (
        <s className="text-sapil-muted font-[400]">
          <span className="sr-only">{t("account.odLineCancelled")} </span>
          {money(orderLineAmount(promotions, line, currency), lineCurrency)}
        </s>
      ) : line.isGift ? (
        // A free gift: its normal price struck through above "Free".
        <span className="flex flex-col items-end">
          {giftWorth != null ? (
            <s className="text-[13px] text-sapil-muted font-[400]">
              <span className="sr-only">{t("bag.was")} </span>
              {money(giftWorth, lineCurrency)}
            </s>
          ) : null}
          {t("account.odFree")}
        </span>
      ) : prices.sale != null ? (
        // As in the bag: the price before offers struck through above the price paid.
        <span className="flex flex-col items-end">
          <s className="text-[13px] text-sapil-muted font-[400]">
            <span className="sr-only">{t("bag.was")} </span>
            {money(prices.list, lineCurrency)}
          </s>
          {money(prices.sale, lineCurrency)}
        </span>
      ) : (
        money(prices.list, lineCurrency)
      ),
      extra: (
        <OrderLineOffers
          promotions={promotions}
          line={line}
          currency={currency}
          locale={locale}
          pill={(fact) => <SapilBundlePill pill={fact} />}
          tags={(input) => <SapilLineOfferTags {...input} />}
        />
      ),
    };
  });
}

/** Units still on the order (cancelled lines are not counted). */
export function itemCountOf(lines: Array<{ quantity: string; cancelled?: boolean }>): number {
  return lines.filter((line) => !line.cancelled).reduce((sum, line) => sum + (Number.parseInt(line.quantity, 10) || 1), 0);
}

type Address = { fullName: string | null; address1: string | null; city: string | null; countryCode: string | null };

export function countryLabel(code: string | null, locale: string): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function AddressLines({ address, locale }: { address: Address; locale: string }): ReactNode {
  const cityLine = [address.city, countryLabel(address.countryCode, locale)].filter(Boolean).join(", ");
  return (
    <p>
      {address.fullName ? <b>{address.fullName}</b> : null}
      {address.address1 ? (
        <>
          <br />
          {address.address1}
        </>
      ) : null}
      {cityLine ? (
        <>
          <br />
          {cityLine}
        </>
      ) : null}
    </p>
  );
}
