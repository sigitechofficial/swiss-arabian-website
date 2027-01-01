import type { CustomerOrderDetailResponse } from "@/features/account/api/customerOrders.service";
import type { OrderTrackingSummary } from "@/features/tracking/api/orderTracking.service";

/**
 * Build a tracking summary from the account order detail, for when the richer
 * tracking endpoint is unavailable. It lacks carrier names, but the delivery
 * estimate, progress, shipments and timeline still render.
 */
export function trackingSummaryFromDetail(
  detail: CustomerOrderDetailResponse,
): OrderTrackingSummary {
  const { order, cancellationWindow, stopRequest } = detail;
  const shipments = order.shipments ?? [];
  // Account detail lists shipment events newest first.
  const latest = shipments[0]?.events?.[0] ?? null;

  return {
    orderId: order.orderId,
    orderNumber: order.orderNumber ?? "",
    displayNumber: order.displayNumber ?? null,
    replacementFor: order.replacementFor ?? null,
    paymentStatus: order.paymentStatus,
    // The server's state for the order and its parcels (UAE-G460).
    customerState: order.customerState,
    bankTransfer: order.bankTransfer,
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
        pickupPoint: order.selectedDeliveryMethod?.pickupPoint ?? null,
        collectBy: null,
        pickupPointChanged: false,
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
    estimatedDeliveryAt: order.estimatedDeliveryAt ?? null,
    // "Delivered on": the order's own delivery fact from the server, the tracking answer's rule
    // (V6); never worked out here from the shipments (second verification pass J8).
    deliveredAt: order.customerState.progressStep === 4 ? order.deliveredAt : null,
    // The account detail's window, in the tracking answer's shape (an older backend left the
    // last three out: no partial cancel, no reason).
    stopRequest,
    // The account page shows the refunds itself, from the same detail.
    refunds: detail.refunds ?? [],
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
