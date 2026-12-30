import { orderPaymentState, paysOffline } from "@/features/checkout/hooks/useOrderConfirmation";
import type { Translator } from "@/lib/i18n/messages";
import type { BankTransfer } from "./bankTransfer";
import { isSettledWithoutPayment, orderPaymentText, type OrderPaymentSummary } from "./paidWithText";

/**
 * What is true about an order's payment, for every page and both brands (UAE-G1484). A page never works it out from the
 * status alone: a cash order stands at AUTHORIZED from the start, and nobody has paid anything yet.
 */
export type OrderPaymentStage =
  /** The payment method took the money. */
  | "received"
  /** The card is approved, the money not taken yet. */
  | "approved"
  /** Cash on delivery the courier has not collected. */
  | "atDoor"
  /** A gift card, points, store credit or an exchange covers all of it: no payment method took anything. */
  | "settled"
  | "waiting"
  /** The shopper sends the money from their bank; the shop has not seen it yet (ST-22). */
  | "transfer"
  | "failed";

type PaidOrder = {
  paymentStatus?: string | null;
  selectedPaymentMethod?: OrderPaymentSummary | null;
  /** How to pay, only while the order waits for its bank transfer. */
  bankTransfer?: BankTransfer | null;
  totals: {
    total: string;
    amountPayable?: string | null;
    giftCardApplied?: string | null;
    loyaltyApplied?: string | null;
    storeCreditApplied?: string | null;
  };
};

/** `status`: newer than the order's own, when the page has asked for it since. */
export function orderPaymentStage(order: PaidOrder, status = order.paymentStatus): OrderPaymentStage {
  const state = orderPaymentState(status);
  if (state === "failed") return "failed";
  const reserved = status?.toUpperCase() === "AUTHORIZED";
  if (paysOffline(order.selectedPaymentMethod)) return state === "success" && !reserved ? "received" : "atDoor";
  if (state === "pending") return order.bankTransfer ? "transfer" : "waiting";
  if (isSettledWithoutPayment(order.selectedPaymentMethod)) return "settled";
  return reserved ? "approved" : "received";
}

/** What the payment method itself takes: less than the total when a gift card, points or store credit paid part. */
export function orderAmountDue(order: PaidOrder): number {
  return Number(order.totals.amountPayable ?? order.totals.total);
}

/** The stage in a few words: "Pay AED 85.00 on delivery". */
export function orderPaymentStageText(
  order: PaidOrder,
  stage: OrderPaymentStage,
  t: Translator,
  language: string | null,
  money: (amount: number) => string,
): string {
  switch (stage) {
    case "atDoor":
      return t("orders.paymentStage.atDoor", { amount: money(orderAmountDue(order)) });
    case "settled":
      return orderPaymentText(order, t, language);
    case "transfer":
      return t("orders.bankTransfer.waiting");
    default:
      return t(`orders.paymentStage.${stage}`);
  }
}
