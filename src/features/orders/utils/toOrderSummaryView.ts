import type { OrderSummaryApi } from "@/features/account/api/customerOrders.service";
import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import type { OrderSummaryView } from "../types/order";
import {
  formatOrderDate,
  customerOrderNote,
  customerOrderStatusDisplay,
  shipmentStatusLabel,
} from "./orderStatus";

/** Live order summary → the dashboard's order card model, in the translator's language. */
export function toOrderSummaryView(
  order: OrderSummaryApi,
  t: Translator = englishTranslator,
  { locale = "en", timeZone }: { locale?: string; timeZone: string },
): OrderSummaryView {
  const { label, tone, headline } = customerOrderStatusDisplay(order.customerState, t);
  return {
    id: order.orderId,
    reference: order.orderNumber ?? order.orderId.slice(0, 8).toUpperCase(),
    dateLabel: formatOrderDate(order.createdAt, { locale, timeZone }),
    channel: "ONLINE",
    fulfilmentLabel: order.shipment ? shipmentStatusLabel(order.shipment.status, t) : t("orders.fulfilment.ship"),
    itemCount: order.itemCount,
    headline,
    statusLabel: label,
    statusTone: tone,
    note: customerOrderNote(order.customerState, t),
    // The orders list carries no product imagery; the card shows a placeholder.
    thumbnail: "",
    isActive: order.customerState.active,
  };
}
