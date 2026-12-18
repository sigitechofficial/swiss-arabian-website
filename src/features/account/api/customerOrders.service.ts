import type { StoreSchema } from "@/lib/api/storeApi";
import { apiGet, apiPost } from "@/lib/api/apiClient";
import { resolveStorefrontContext } from "@/lib/storefront/context";
import type { OrderTrackingTimeline } from "@/features/tracking/api/orderTracking.service";

// ─── Types ────────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "DRAFT" | "PAYMENT_PENDING" | "PAYMENT_AUTHORIZED" | "PAID"
  | "CANCELLATION_WINDOW" | "READY_FOR_FULFILLMENT" | "FULFILLMENT_QUEUED"
  | "SHIPMENT_CREATED" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED"
  | "REFUND_PENDING" | "REFUNDED" | "MANUAL_REVIEW" | "FAILED";

export type OrderPaymentStatus =
  | "PENDING" | "AUTHORIZED" | "PAID" | "FAILED"
  | "REFUNDED" | "PARTIALLY_REFUNDED" | "NOT_REQUIRED";

export type OrderFulfillmentStatus =
  | "NOT_READY" | "READY" | "QUEUED"
  | "PARTIALLY_FULFILLED" | "FULFILLED" | "CANCELLED";

/** One order in the account list: generated from the backend (verification V12). */
export type OrderSummaryApi = StoreSchema<"StorefrontCustomerOrderSummaryDto">;

export type PaginatedOrdersResponse = StoreSchema<"StorefrontPaginatedOrdersDto">;

/** Shipment event as embedded in the account order detail (newest first). */
/*
 * The order page answer (`/storefront/customer/orders/{orderId}`) is read from the backend's
 * published types (second verification J7), never kept by hand.
 */
export type ShipmentDetailEvent = StoreSchema<"StorefrontOrderShipmentEventDto">;

export type ShipmentDetail = StoreSchema<"StorefrontOrderShipmentDto">;

/** Why online cancel is unavailable (the order's after-sales policy or the clock). */
export type CancellationBlockedCode = StoreSchema<"StorefrontCancellationBlockedCode">;

export type CancellationWindow = StoreSchema<"StorefrontCancellationWindowDto">;

/** Customer state of one refund (backend maps its internal statuses). */
export type CustomerRefundState = StoreSchema<"StorefrontRefundState">;

/** `card` is the original online payment; `original_order`: exchange credit, back to how the original order was paid. */
export type CustomerRefundPartType = StoreSchema<"StorefrontRefundPartType">;
export type CustomerRefundPartState = StoreSchema<"StorefrontRefundPartState">;

/** One tender leg of a refund: where that share of the money goes back. */
export type CustomerRefundPartApi = StoreSchema<"StorefrontCustomerRefundPartDto">;

export type CustomerRefundApi = StoreSchema<"StorefrontCustomerRefundDto">;

export type CustomerOrderDetailResponse = StoreSchema<"StorefrontCustomerOrderDetailDto">;

export interface CancelOrderResponse {
  orderId: string;
  cancellationAccepted: boolean;
  orderCancelled: boolean;
  requiresRefund: boolean;
  requiresManualReview?: boolean;
  /** Some items were cancelled; the order goes on with the rest. */
  partial?: boolean;
  /** Partial cancel: the drop in the order total (refunded unless cash on delivery). */
  refundAmount?: string;
  offerAdjustmentAmount?: string;
  deliveryChargeAmount?: string;
  /** Present when the Backend registered a refund. Absent for unpaid cancellations. */
  refund?: {
    refundId?: string | null;
    status?: string | null;
    resultState?: string | null;
    blockedCode?: string | null;
    amount?: string | null;
    currency?: string | null;
    requiresManualReview?: boolean;
  } | null;
}

/**
 * The guide documents this endpoint with detail-style events
 * (`status` / `occurredAt`), but the live API returns the carrier timeline
 * shape — `eventStatus` / `eventTime` / `title`, plus `carrier`,
 * `shipmentNumber` and a merged `timeline`. Typed to what it actually sends.
 */
export type CustomerOrderTrackingResponse = OrderTrackingTimeline & {
  orderId: string;
  fulfillmentStatus: string;
};

// ─── Service functions ────────────────────────────────────────────────────────

export interface ListOrdersParams {
  limit?: number;
  offset?: number;
  status?: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  from?: string;
  to?: string;
}

/**
 * GET /storefront/customer/orders
 * JWT required. Returns paginated order history.
 */
function withMarket(params: URLSearchParams): URLSearchParams {
  const ctx = resolveStorefrontContext();
  if (ctx.zoneCode?.trim()) params.set("zoneCode", ctx.zoneCode.trim());
  if (ctx.salesChannelCode?.trim()) {
    params.set("salesChannelCode", ctx.salesChannelCode.trim());
  }
  return params;
}

export async function listOrders(params: ListOrdersParams = {}): Promise<PaginatedOrdersResponse> {
  const q = withMarket(new URLSearchParams({
    limit: String(params.limit ?? 20),
    offset: String(params.offset ?? 0),
  }));
  if (params.status) q.set("status", params.status);
  if (params.paymentStatus) q.set("paymentStatus", params.paymentStatus);
  if (params.fulfillmentStatus) q.set("fulfillmentStatus", params.fulfillmentStatus);
  if (params.from) q.set("from", params.from);
  if (params.to) q.set("to", params.to);
  return apiGet<PaginatedOrdersResponse>(`/storefront/customer/orders?${q}`);
}

/**
 * GET /storefront/customer/orders/:orderId
 * JWT required. Full order detail with shipments + cancellation window.
 */
export async function getCustomerOrderDetail(orderId: string): Promise<CustomerOrderDetailResponse> {
  return apiGet<CustomerOrderDetailResponse>(
    `/storefront/customer/orders/${orderId}?${withMarket(new URLSearchParams()).toString()}`,
  );
}

export interface CancelItemInput {
  orderLineId: string;
  quantity: number;
}

/** What cancelling some items would do. Nothing is changed. */
export interface CancelItemsPreview {
  /** Every item chosen: the whole order would be cancelled. */
  wholeOrder: boolean;
  /** Cash on delivery: the courier collects less; gift card / points above the new total come back. */
  cashOnDelivery: boolean;
  /** Cash the courier collects after the cancel (new total minus gift card, points, credit). */
  cashOnDeliveryAmount?: string | null;
  /** Cash the courier would collect without the cancel. */
  cashOnDeliveryAmountBefore?: string | null;
  cancelledAmount: string;
  offerAdjustmentAmount: string;
  deliveryChargeAmount: string;
  refundAmount: string;
  totalBefore: string;
  totalAfter: string;
  giftsRemoved: { orderLineId: string; sku: string | null; productName: string | null }[];
}

/**
 * POST /storefront/customer/orders/:orderId/cancel/preview
 * JWT required. Only when cancellationWindow.canCancelItems === true.
 */
export async function previewCancelItems(orderId: string, items: CancelItemInput[]): Promise<CancelItemsPreview> {
  return apiPost<CancelItemsPreview>(
    `/storefront/customer/orders/${orderId}/cancel/preview?${withMarket(new URLSearchParams()).toString()}`,
    { items },
  );
}

/**
 * POST /storefront/customer/orders/:orderId/cancel with items.
 * One idempotency key per confirmation, so a repeated tap returns the first result.
 */
export async function cancelOrderItems(
  orderId: string,
  items: CancelItemInput[],
  idempotencyKey: string,
): Promise<CancelOrderResponse> {
  return apiPost<CancelOrderResponse>(
    `/storefront/customer/orders/${orderId}/cancel?${withMarket(new URLSearchParams()).toString()}`,
    // No reason text: the backend records its own staff reason (never shopper-language English).
    { items, idempotencyKey },
  );
}

/**
 * POST /storefront/customer/orders/:orderId/cancel
 * JWT required. Only call when cancellationWindow.canCancel === true. The backend records the
 * staff reason itself, so the website sends none.
 */
export async function cancelOrder(orderId: string): Promise<CancelOrderResponse> {
  return apiPost<CancelOrderResponse>(
    `/storefront/customer/orders/${orderId}/cancel?${withMarket(new URLSearchParams()).toString()}`,
    { idempotencyKey: `cancel-${orderId}` },
  );
}

/**
 * GET /storefront/customer/orders/:orderId/tracking
 * JWT required. Merged tracking timeline for all shipments.
 */
export async function getCustomerOrderTracking(orderId: string): Promise<CustomerOrderTrackingResponse> {
  return apiGet<CustomerOrderTrackingResponse>(
    `/storefront/customer/orders/${orderId}/tracking?${withMarket(new URLSearchParams()).toString()}`,
  );
}
