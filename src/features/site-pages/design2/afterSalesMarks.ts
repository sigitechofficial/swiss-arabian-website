import type { AfterSalesCopyItem } from "@/features/afterSales/types/afterSales";

/**
 * Whether an after-sales rule's setting is something we do (a tick) or do not do (a cross), for
 * Design 2's "We refund / We do not refund" checklists. A setting not listed here is neither and
 * shows in the second list without a mark, so a rule is never left out.
 */
const YES = new Set([
  "RETURN_WINDOW.DELIVERED",
  "RETURN_WINDOW.SHIPPED",
  "LATE_REQUESTS.REVIEWED",
  "OPENED_ITEMS.RETURNABLE",
  "RETURN_SHIPPING_FEE.FREE",
  "RESTOCKING_FEE.NONE",
  "DELIVERY_REFUND.ALWAYS",
  "DELIVERY_REFUND.OUR_FAULT_ONLY",
  "EXCHANGES.AVAILABLE",
  "CANCELLATION.WINDOW",
  "CANCELLATION.WINDOW_SIGNED_IN",
  "CANCEL_ITEMS.ALLOWED",
  "OUR_FAULT.FULL_REFUND",
  "OUR_FAULT.NO_FEES",
  "RTO.FULL_REFUND",
  "FREE_GIFT.KEEP_FREE",
]);

const NO = new Set([
  "RETURN_WINDOW.DISABLED",
  "LATE_REQUESTS.CLOSED",
  "OPENED_ITEMS.OUR_FAULT_ONLY",
  "OPENED_ITEMS.UNOPENED_ONLY",
  "NON_RETURNABLE_ITEMS.SOME",
  "RETURN_SHIPPING_FEE.FLAT",
  "RETURN_SHIPPING_FEE.FLAT_ALWAYS",
  "RESTOCKING_FEE.PERCENT",
  "RESTOCKING_FEE.PERCENT_ALWAYS",
  "DELIVERY_REFUND.NEVER",
  "EXCHANGES.DISABLED",
  "RTO.KEEPS_DELIVERY",
  "RTO.KEEPS_DELIVERY_AND_CHARGE",
  "RTO.CHARGE_ONLY",
]);

export function afterSalesMark(item: Pick<AfterSalesCopyItem, "key" | "variant">): "yes" | "no" | null {
  const id = `${item.key}.${item.variant}`;
  return YES.has(id) ? "yes" : NO.has(id) ? "no" : null;
}
