import type { StoreSchema } from "@/lib/api/storeApi";
import { apiGet, apiPost } from "@/lib/api/apiClient";
import type { CancelOrderResponse } from "@/features/account/api/customerOrders.service";
import { storefrontContextQuery } from "@/lib/storefront/context";

/**
 * `/storefront/order-tracking/:orderNumber`: the answer's types are generated from the backend's
 * OpenAPI document (verification V12). Proof is either the one-time `orderAccessToken` (guests) or the
 * customer's JWT for their own order; the order number alone is refused (422).
 */

export type TrackingEvent = StoreSchema<"GuestTrackingEventDto">;

/** Pick the page's language from `displayNames` with `nameInLanguage`. */
export type TrackingDeliveryMethod = StoreSchema<"GuestDeliveryMethodDto">;

/** `trackingUrl` is a third-party carrier page: open it in a new tab, never route to it. */
export type TrackingShipment = StoreSchema<"GuestShipmentSummaryDto">;

export type TrackingCancellationWindow = StoreSchema<"StorefrontCancellationWindowDto">;

export type OrderTrackingSummary = StoreSchema<"GuestOrderTrackingSummaryDto">;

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

/**
 * A guest cancels the whole order from order tracking, inside its cancellation window, when the
 * market lets everyone cancel online. The proof goes in the body; the same key on a retry gets
 * the first answer back.
 */
export async function cancelOrderAsGuest(
  orderNumber: string,
  proof: TrackingProof,
  idempotencyKey: string,
): Promise<CancelOrderResponse> {
  return apiPost<CancelOrderResponse>(
    `/storefront/order-tracking/${encodeURIComponent(orderNumber)}/cancel`,
    // No reason text: the backend records its own staff reason.
    { ...proof, idempotencyKey },
    { skipAuth: true },
  );
}

/** "I no longer want this order" from order tracking, while the summary's stopRequest.canAsk is true. */
export async function stopOrderAsGuest(
  orderNumber: string,
  proof: TrackingProof,
): Promise<StoreSchema<"StorefrontStopRequestDto">> {
  return apiPost<StoreSchema<"StorefrontStopRequestDto">>(
    `/storefront/order-tracking/${encodeURIComponent(orderNumber)}/stop-request`,
    { ...proof },
    { skipAuth: true },
  );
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
