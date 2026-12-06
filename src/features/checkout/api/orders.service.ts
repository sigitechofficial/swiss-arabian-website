import { getAccessToken } from "@/lib/auth/token";
import { apiGet, apiPost } from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";
import { getOrCreateGuestToken } from "@/features/cart/utils/guestToken";
import type {
  OrderPaymentStatusResponse,
  OrderResponse,
  PaymentInitiationResponse,
} from "../types/checkout";

function buildContextParams(): URLSearchParams {
  const params = new URLSearchParams(storefrontContextQuery());
  if (!getAccessToken()) {
    const guestToken = getOrCreateGuestToken();
    if (guestToken) params.set("guestToken", guestToken);
  }
  return params;
}

function buildGuestParam(): URLSearchParams {
  const params = new URLSearchParams(storefrontContextQuery());
  if (!getAccessToken()) {
    const guestToken = getOrCreateGuestToken();
    if (guestToken) params.set("guestToken", guestToken);
  }
  return params;
}

/** POST /storefront/orders/from-checkout — the final submit. */
export async function placeOrder(dto: {
  checkoutSessionId: string;
  idempotencyKey?: string;
  /**
   * The total and amount to pay the shopper saw when clicking Place order.
   * If the backend's fresh quote differs (an offer ended, a price changed) it
   * answers 409 PRICING_CHANGED before creating the order (checkout QA-048).
   */
  expectedTotal?: string;
  expectedAmountPayable?: string;
}): Promise<OrderResponse> {
  return apiPost<OrderResponse>(
    `/storefront/orders/from-checkout?${buildContextParams().toString()}`,
    dto,
  );
}

export async function getOrder(orderId: string): Promise<OrderResponse> {
  return apiGet<OrderResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}?${buildGuestParam().toString()}`,
  );
}

export type InitiatePaymentDto = {
  idempotencyKey?: string;
  /** Where the gateway sends the browser after paying. */
  returnUrl?: string;
  /** Where the gateway sends the browser when the shopper cancels. */
  cancelUrl?: string;
  /** Shopper's language (checkout's); saved on the order, sent to Tabby as `lang`. */
  locale?: string;
  /**
   * Both ids are whitelisted by the DTO (verified against the live API): the
   * Paymob/Stripe guides require `zonePaymentMethodId`, the reference sends
   * `paymentMethodId`. Sending both satisfies either reading.
   */
  zonePaymentMethodId?: string;
  paymentMethodId?: string;
  metadata?: Record<string, string>;
};

export async function initiatePayment(
  orderId: string,
  dto: InitiatePaymentDto = {},
): Promise<PaymentInitiationResponse> {
  return apiPost<PaymentInitiationResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/initiate?${buildGuestParam().toString()}`,
    dto,
  );
}

export type ReleaseOrderToCartResponse = {
  orderId: string;
  /** released: bag reopened (`cartId`) · paid: it was paid after all · not_released: order kept */
  outcome: "released" | "paid" | "not_released";
  cartId: string | null;
};

/** Shopper left payment unpaid: cancel the unpaid order and reopen its bag (Tabby QA). */
export async function releaseOrderToCart(orderId: string): Promise<ReleaseOrderToCartResponse> {
  return apiPost<ReleaseOrderToCartResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/release-to-cart?${buildGuestParam().toString()}`,
    {},
  );
}

export type AbandonPaymentStepResponse = {
  orderId: string;
  /** CLOSED_AT_PROVIDER · RECORDED (a late success still counts) · NOTHING_OPEN */
  outcome: "CLOSED_AT_PROVIDER" | "RECORDED" | "NOTHING_OPEN";
};

/**
 * The shopper cancelled the bank's 3-D Secure step (DECISIONS #9): the open payment is closed at
 * the provider where it can be, else recorded. The order stays payable: they can pay again at once.
 */
export async function abandonPaymentStep(orderId: string): Promise<AbandonPaymentStepResponse> {
  return apiPost<AbandonPaymentStepResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/abandon?${buildGuestParam().toString()}`,
    {},
  );
}

export async function getPaymentStatus(
  orderId: string,
): Promise<OrderPaymentStatusResponse> {
  return apiGet<OrderPaymentStatusResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment-status?${buildGuestParam().toString()}`,
  );
}

const TERMINAL_SUCCESS = new Set(["PAID", "AUTHORIZED"]);
/** Both payment guides list CANCELLED as terminal; the reference omitted it. */
const TERMINAL_FAILURE = new Set(["FAILED", "DECLINED", "CANCELLED"]);

/**
 * Payment is confirmed by the provider webhook, never by the browser redirect
 * (or a gateway's `success=true` query param), so poll the backend. Defaults
 * follow the Paymob brief: every ~2.5s, up to 12 times (~30s, same window the
 * Stripe guide uses).
 */
export async function pollUntilPaymentSettles(
  orderId: string,
  { attempts = 12, delayMs = 2500 }: { attempts?: number; delayMs?: number } = {},
): Promise<{ success: boolean; status: string }> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await getPaymentStatus(orderId);
      const status = res.orderPaymentStatus?.toUpperCase() ?? "";
      if (TERMINAL_SUCCESS.has(status)) return { success: true, status };
      if (TERMINAL_FAILURE.has(status)) return { success: false, status };
    } catch {
      // Transient — keep polling.
    }
    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return { success: false, status: "TIMEOUT" };
}
