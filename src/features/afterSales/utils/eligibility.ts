import { englishTranslator, type MessageKey, type Translator } from "@/lib/i18n/messages";
import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";

/**
 * Show "Request return / exchange" once the order has shipped: the tracker step the server decided
 * for the customer (`customerState`, order state split) is Shipped or Delivered. The server's
 * after-sales options still decide what may be asked; this only keeps the buttons off orders that
 * have not left the warehouse or left the delivery path (cancelled, refunded, not delivered).
 */
export function isOrderEligibleForAfterSales(
  state: Pick<CustomerOrderState, "progressStep"> | null | undefined,
): boolean {
  return state?.progressStep != null && state.progressStep >= 3;
}

/**
 * Where the order is for the after-sales wording: shipped (Shipped or Delivered), not shipped yet
 * (it still will), or off the delivery path (cancelled, refunded, not delivered): it never will.
 */
export type AfterSalesShipping = "SHIPPED" | "NOT_YET" | "OFF_PATH";

export function afterSalesShipping(
  state: Pick<CustomerOrderState, "progressStep"> | null | undefined,
): AfterSalesShipping {
  if (!state) return "NOT_YET";
  if (state.progressStep == null) return "OFF_PATH";
  return state.progressStep >= 3 ? "SHIPPED" : "NOT_YET";
}

export const RETURN_REASON_LABELS: Record<string, string> = {
  DAMAGED_ITEM: "Damaged item",
  WRONG_ITEM: "Wrong item received",
  DEFECTIVE_ITEM: "Defective item",
  SIZE_OR_VARIANT_ISSUE: "Size or variant issue",
  NOT_AS_DESCRIBED: "Not as described",
  CUSTOMER_CHANGED_MIND: "Changed my mind",
  LATE_DELIVERY: "Late delivery",
  DUPLICATE_ORDER: "Duplicate order",
  ALLERGY_OR_SAFETY_CONCERN: "Allergy or safety concern",
  OTHER: "Other",
};

export const RETURN_RESOLUTION_LABELS: Record<string, string> = {
  REFUND: "Refund",
  EXCHANGE: "Exchange",
  STORE_CREDIT: "Store credit",
  OTHER: "Other",
};

export const EXCHANGE_REASON_LABELS: Record<string, string> = {
  WRONG_ITEM: "Wrong item received",
  WRONG_VARIANT: "Wrong variant / size",
  DAMAGED_ITEM: "Damaged item",
  DEFECTIVE_ITEM: "Defective item",
  CUSTOMER_PREFERENCE: "Preference change",
  OTHER: "Other",
};

export const EXCHANGE_TYPE_LABELS: Record<string, string> = {
  SAME_ITEM: "Same item",
  DIFFERENT_VARIANT: "Different variant",
  DIFFERENT_PRODUCT: "Different product",
  SIZE_OR_COLOR_CHANGE: "Size or colour change",
  OTHER: "Other",
};

export type AfterSalesOptionGroup = "returnReason" | "returnResolution" | "exchangeReason" | "exchangeType";

const OPTION_GROUPS: Record<AfterSalesOptionGroup, Record<string, string>> = {
  returnReason: RETURN_REASON_LABELS,
  returnResolution: RETURN_RESOLUTION_LABELS,
  exchangeReason: EXCHANGE_REASON_LABELS,
  exchangeType: EXCHANGE_TYPE_LABELS,
};

/** A reason / resolution / exchange type in the translator's language (`afterSales.<group>.<CODE>`). */
export function afterSalesOptionLabel(
  group: AfterSalesOptionGroup,
  code: string,
  t: Translator = englishTranslator,
): string {
  if (!(code in OPTION_GROUPS[group])) return code;
  return t(`afterSales.${group}.${code}` as MessageKey);
}

/** The codes of a group, in display order. */
export function afterSalesOptionCodes(group: AfterSalesOptionGroup): string[] {
  return Object.keys(OPTION_GROUPS[group]);
}

const STATUS_KEY: Record<string, MessageKey> = {
  REQUESTED: "afterSales.status.requested",
  PENDING_REVIEW: "afterSales.status.pendingReview",
  APPROVED: "afterSales.status.approved",
  REJECTED: "afterSales.status.rejected",
  CANCELLED: "afterSales.status.cancelled",
  CLOSED: "afterSales.status.closed",
  COMPLETED: "afterSales.status.completed",
  RECEIVED: "afterSales.status.received",
  INSPECTED: "afterSales.status.inspected",
  REFUND_PROCESSING: "afterSales.status.refundProcessing",
  REFUND_COMPLETED: "afterSales.status.refundCompleted",
  WAITING_FOR_RETURN: "afterSales.status.waitingReturn",
  WAITING_FOR_ORIGINAL_RETURN: "afterSales.status.waitingReturn",
  ORIGINAL_RECEIVED: "afterSales.status.originalReceived",
  REPLACEMENT_CREATED: "afterSales.status.replacementCreated",
  REPLACEMENT_ORDER_CREATED: "afterSales.status.replacementCreated",
  ADDITIONAL_PAYMENT_DUE: "afterSales.status.paymentDue",
  // Return request statuses as the backend sends them.
  DRAFT: "afterSales.status.requested",
  RETURN_SHIPMENT_PENDING: "afterSales.status.shipmentArranged",
  RETURN_SHIPMENT_CREATED: "afterSales.status.shipmentArranged",
  IN_TRANSIT: "afterSales.status.inTransit",
  INSPECTION_PENDING: "afterSales.status.inspecting",
  REFUND_PENDING: "afterSales.status.refundProcessing",
  REFUNDED: "afterSales.status.refundCompleted",
  EXCHANGE_PENDING: "afterSales.status.exchangePending",
  EXCHANGED: "afterSales.status.completed",
  MANUAL_REVIEW: "afterSales.status.pendingReview",
  FAILED: "afterSales.status.pendingReview",
};

export function afterSalesStatusLabel(status: string, t: Translator = englishTranslator): string {
  return t(STATUS_KEY[status?.toUpperCase() ?? ""] ?? "afterSales.status.inProgress");
}
