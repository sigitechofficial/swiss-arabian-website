import type { MessageKey } from "@/lib/i18n/messages";
import type { StorefrontExchangeSummaryView, StorefrontReturnSummaryView } from "../types/afterSales";

/** How far a return / exchange is, as the steps its card shows (every brand). The emails use the same steps. */
export type RequestStep = { label: MessageKey; state: "done" | "current" | "next" };

type Track = { labels: MessageKey[]; at: Record<string, number> };

const RETURN: Track = {
  labels: ["afterSales.status.requested", "afterSales.status.approved", "afterSales.status.received", "afterSales.status.refundCompleted"],
  at: {
    REQUESTED: 0,
    PENDING_REVIEW: 0,
    APPROVED: 1,
    RETURN_SHIPMENT_PENDING: 1,
    RETURN_SHIPMENT_CREATED: 1,
    IN_TRANSIT: 1,
    RECEIVED: 2,
    INSPECTION_PENDING: 2,
    INSPECTED: 2,
    REFUND_PENDING: 2,
    REFUNDED: 3,
  },
};

const EXCHANGE: Track = {
  labels: [
    "afterSales.status.requested",
    "afterSales.status.approved",
    "afterSales.status.received",
    "orders.step.shipped",
    "afterSales.status.completed",
  ],
  at: {
    REQUESTED: 0,
    PENDING_REVIEW: 0,
    APPROVED: 1,
    WAITING_FOR_RETURN: 1,
    RETURN_RECEIVED: 2,
    REPLACEMENT_PENDING: 2,
    REPLACEMENT_ORDER_CREATED: 2,
    REPLACEMENT_SHIPPED: 3,
    COMPLETED: 4,
  },
};

/**
 * Null when there is no line to show: the request ended another way (refused, cancelled, closed
 * without a refund) or is on hold, where its step is not known.
 */
export function requestProgress(
  request: Pick<StorefrontReturnSummaryView, "returnNumber" | "status"> | Pick<StorefrontExchangeSummaryView, "exchangeNumber" | "status">,
): RequestStep[] | null {
  const track = "returnNumber" in request ? RETURN : EXCHANGE;
  const at = track.at[request.status?.toUpperCase()];
  if (at === undefined) return null;
  return track.labels.map((label, index) => ({
    label,
    state: index < at ? "done" : index === at ? "current" : "next",
  }));
}
