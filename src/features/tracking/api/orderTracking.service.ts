import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
import type { CancellationBlockedCode } from "@/features/account/api/customerOrders.service";
import { apiGet } from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";

/**
 * `/storefront/order-tracking/:orderNumber` — shapes verified against the live
 * API. Proof is either the one-time `orderAccessToken` (guests) or the
 * customer's JWT for their own order; the order number alone is refused (422).
 */

export interface TrackingEvent {
  eventStatus: string;
  eventTime: string;
  title: string | null;
  description: string | null;
  location: string | null;
  countryCode: string | null;
  partnerCode: string;
  trackingNumber: string | null;
}

export interface TrackingDeliveryMethod {
  methodCode: string;
  /** In the order's language. */
  displayName: string | null;
  /** Every language (`{ en, ar, … }`): pick the page's with `nameInLanguage`. */
  displayNames?: Readonly<Record<string, string>> | null;
  methodType?: string | null;
  estimatedMinDays: number | null;
  estimatedMaxDays: number | null;
}

export interface TrackingShipment {
  shipmentId: string;
  shipmentNumber: string;
  status: string;
  deliveryMethod: TrackingDeliveryMethod;
  shippingPartner: { partnerCode: string; displayName: string | null };
  trackingNumber: string | null;
  /** Third-party carrier page — open in a new tab, never route to it. */
  trackingUrl: string | null;
  shippedAt: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  itemCount: number;
  items: { sku: string; productName: string | null; quantity: string }[];
  latestTrackingEvent: TrackingEvent | null;
}

export interface TrackingCancellationWindow {
  isInsideWindow: boolean;
  canCancel: boolean;
  remainingSeconds: number | null;
  endsAt: string | null;
  /** Why online cancel is unavailable; older backends omit it. */
  blockedCode?: CancellationBlockedCode | null;
  reason?: string | null;
}

export interface OrderTrackingSummary {
  orderId: string;
  orderNumber: string;
  /** The number to show: the Shopify number for orders from the old store, else orderNumber (UAE-G191). */
  displayNumber?: string | null;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  /** Where the order is for its customer, as the server decides it (UAE-G460). */
  customerState: CustomerOrderState;
  createdAt: string;
  currency: string;
  total: string;
  itemCount: number;
  isGuestOrder: boolean;
  shipments: TrackingShipment[];
  latestTrackingStatus: string | null;
  latestTrackingEventTime: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  cancellationWindow: TrackingCancellationWindow | null;
  timeline: {
    eventType: string;
    title: string | null;
    description: string | null;
    occurredAt: string;
  }[];
}

export interface OrderTrackingTimeline {
  orderNumber: string;
  latestStatus: string | null;
  latestEventTime: string | null;
  shipments: {
    shipmentId: string;
    shipmentNumber: string;
    status: string;
    trackingNumber: string | null;
    trackingUrl: string | null;
    carrier: { partnerCode: string; displayName: string | null };
    deliveryMethod: TrackingDeliveryMethod;
    latestEvent: TrackingEvent | null;
    events: TrackingEvent[];
  }[];
  timeline: (TrackingEvent & { shipmentId: string })[];
}

/**
 * How a guest shows an order is theirs (UAE-G716): the signed link from the order email, the
 * email or phone given at checkout, or the access token the checkout kept on this device. With
 * no proof the request is the signed-in shopper's own (their sign-in decides).
 */
export type TrackingProof =
  | { link: string }
  | { contact: string }
  | { orderAccessToken: string };

function trackingRequest(path: string, proof?: TrackingProof | null) {
  const qs = new URLSearchParams(storefrontContextQuery());
  if (proof) {
    for (const [key, value] of Object.entries(proof)) qs.set(key, value);
    return { url: `${path}?${qs.toString()}`, options: { skipAuth: true } };
  }
  return { url: `${path}?${qs.toString()}`, options: {} };
}

export async function getOrderTracking(
  orderNumber: string,
  proof?: TrackingProof | null,
): Promise<OrderTrackingSummary> {
  const { url, options } = trackingRequest(
    `/storefront/order-tracking/${encodeURIComponent(orderNumber)}`,
    proof,
  );
  return apiGet<OrderTrackingSummary>(url, options);
}

export async function getOrderTrackingTimeline(
  orderNumber: string,
  proof?: TrackingProof | null,
): Promise<OrderTrackingTimeline> {
  const { url, options } = trackingRequest(
    `/storefront/order-tracking/${encodeURIComponent(orderNumber)}/tracking`,
    proof,
  );
  return apiGet<OrderTrackingTimeline>(url, options);
}
