import type { CustomerOrderDetailResponse } from "@/features/account/api/customerOrders.service";
import type { OrderTrackingSummary } from "@/features/tracking/api/orderTracking.service";

/**
 * Build a tracking summary from the account order detail, for when the richer
 * tracking endpoint is unavailable. It lacks carrier names and delivery
 * estimates, but the progress, shipments and timeline still render.
 */
export function trackingSummaryFromDetail(
  detail: CustomerOrderDetailResponse,
): OrderTrackingSummary {
  const { order, cancellationWindow } = detail;
  const shipments = order.shipments ?? [];
  // Account detail lists shipment events newest first.
  const latest = shipments[0]?.events?.[0] ?? null;

  return {
    orderId: order.orderId,
    orderNumber: order.orderNumber ?? "",
    displayNumber: order.displayNumber ?? null,
    status: order.status,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    // The server's state for the order and its parcels (UAE-G460).
    customerState: order.customerState,
    createdAt: order.createdAt,
    currency: order.currency,
    total: order.totals.total,
    // Units (2 bottles = 2 items), as the emails count them.
    itemCount: order.lines.reduce((sum, line) => sum + (Number.parseInt(line.quantity, 10) || 1), 0),
    isGuestOrder: order.customer.isGuest,
    shipments: shipments.map((shipment) => ({
      shipmentId: shipment.shipmentId,
      shipmentNumber: "",
      status: shipment.status,
      deliveryMethod: {
        methodCode: order.selectedDeliveryMethod?.methodCode ?? "",
        displayName: null,
        displayNames: {},
        methodType: null,
        estimatedMinDays: null,
        estimatedMaxDays: null,
      },
      shippingPartner: {
        partnerCode: order.selectedDeliveryMethod?.partnerCode ?? "",
        displayName: null,
      },
      trackingNumber: shipment.trackingNumber,
      trackingUrl: shipment.trackingUrl,
      shippedAt: null,
      estimatedDeliveryAt: null,
      deliveredAt: shipment.deliveredAt,
      itemCount: 0,
      items: [],
      latestTrackingEvent: shipment.events?.[0]
        ? {
            eventStatus: shipment.events[0].status,
            eventTime: shipment.events[0].occurredAt,
            title: null,
            description: shipment.events[0].description,
            location: null,
            countryCode: null,
            partnerCode: order.selectedDeliveryMethod?.partnerCode ?? "",
            trackingNumber: shipment.trackingNumber,
          }
        : null,
    })),
    latestTrackingStatus: latest?.status ?? null,
    latestTrackingEventTime: latest?.occurredAt ?? null,
    estimatedDeliveryAt: null,
    // "Delivered on" only for a delivered order: when its last parcel arrived (verification V6:
    // never the date of one parcel of a partly delivered order, nor of a cancelled shipment).
    deliveredAt:
      order.customerState.progressStep === 4
        ? (shipments
            .filter((s) => s.status !== "CANCELLED")
            .map((s) => s.deliveredAt)
            .filter((at): at is string => Boolean(at))
            .sort()
            .at(-1) ?? null)
        : null,
    // The account detail's window, in the tracking answer's shape (an older backend left the
    // last three out: no partial cancel, no reason).
    cancellationWindow: cancellationWindow
      ? {
          ...cancellationWindow,
          canCancelItems: cancellationWindow.canCancelItems ?? false,
          blockedCode: cancellationWindow.blockedCode ?? null,
          reason: cancellationWindow.reason ?? null,
        }
      : null,
    timeline: (order.timeline ?? []).map((event) => ({ ...event, description: null })),
  };
}
