import type { MessageKey, Translator } from "@/lib/i18n/messages";
import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
import { monthNameOf } from "@/features/subscriptions/utils/subscriptionMonthlyTracker";

/** The subscription a box order belongs to (backend `subscription` on orders; D51). */
export type OrderSubscriptionLink = {
  subscriptionId: string;
  planName: string;
  cycleNumber: number;
  periodStart: string | null;
  timeZone: string | null;
};

/** The box's month in the market's time zone ("January"), or null when the order doesn't know it. */
export function subscriptionBoxMonth(link: OrderSubscriptionLink, locale: string): string | null {
  return link.periodStart ? monthNameOf(link.periodStart, locale, link.timeZone ?? "UTC") : null;
}

/** "Scent Club Plus · January box" (or "Scent Club Plus · box 2" when the month isn't known). */
export function subscriptionBoxLine(link: OrderSubscriptionLink, t: Translator, locale: string): string {
  const month = subscriptionBoxMonth(link, locale);
  return month
    ? t("orders.subBox.line", { plan: link.planName, month })
    : t("orders.subBox.lineNumber", { plan: link.planName, number: link.cycleNumber });
}

export function subscriptionHref(link: OrderSubscriptionLink): string {
  return `/account/subscription/${encodeURIComponent(link.subscriptionId)}`;
}

/**
 * What a cancelled box's card says first: it was cancelled, and whether it is refunded. Null for a box
 * that wasn't cancelled. The backend gives these states to cancelled orders only: a box sent back
 * after delivery keeps its delivered step.
 */
export function cancelledBoxMessage(state: Pick<CustomerOrderState, "stopped">): MessageKey | null {
  switch (state.stopped) {
    case "CANCELLED":
      return "orders.subBox.cancelled";
    case "REFUND_PENDING":
      return "orders.subBox.cancelledRefundPending";
    case "REFUNDED":
      return "orders.subBox.cancelledRefunded";
    default:
      return null;
  }
}
