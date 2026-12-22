import { shopperGet, shopperPost } from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";
import type {
  OrderPaymentStatusResponse,
  OrderResponse,
  PaymentInitiationResponse,
} from "../types/checkout";

/**
 * The market context of a order call. Who the shopper is (session or guest token) is added by
 * the API client when the call is sent (`shopper*` calls, UAE-G911), never here.
 */
function buildContextParams(): URLSearchParams {
  return new URLSearchParams(storefrontContextQuery());
}

/** Same as buildContextParams: sessions also store the context; the channel still goes on the URL. */
function buildGuestParam(): URLSearchParams {
  return buildContextParams();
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
  return shopperPost<OrderResponse>(
    `/storefront/orders/from-checkout?${buildContextParams().toString()}`,
    dto,
  );
}

export async function getOrder(orderId: string): Promise<OrderResponse> {
  return shopperGet<OrderResponse>(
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
  return shopperPost<PaymentInitiationResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/initiate?${buildGuestParam().toString()}`,
    dto,
  );
}

export type ReleaseOrderToCartResponse = {
  orderId: string;
  /**
   * released: bag reopened (`cartId`) · paid: it was paid after all · payment_open: it may still be
   * going through, ask the shopper · not_released: order kept
   */
  outcome: "released" | "paid" | "payment_open" | "not_released";
  cartId: string | null;
};

/**
 * Shopper left payment unpaid: cancel the unpaid order and reopen its bag (Tabby QA). `leavePayment`:
 * they chose to, so a payment that may still be running is cancelled too.
 */
export async function releaseOrderToCart(orderId: string, leavePayment: boolean): Promise<ReleaseOrderToCartResponse> {
  return shopperPost<ReleaseOrderToCartResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/release-to-cart?${buildGuestParam().toString()}`,
    { leavePayment },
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
  return shopperPost<AbandonPaymentStepResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment/abandon?${buildGuestParam().toString()}`,
    {},
  );
}

export async function getPaymentStatus(
  orderId: string,
): Promise<OrderPaymentStatusResponse> {
  return shopperGet<OrderPaymentStatusResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/payment-status?${buildGuestParam().toString()}`,
  );
}

const TERMINAL_SUCCESS = new Set(["PAID", "AUTHORIZED"]);

/** The platform says the order is paid (or its payment authorized): nothing is left to pay. */
export function isPaidStatus(status: string | null | undefined): boolean {
  return TERMINAL_SUCCESS.has((status ?? "").toUpperCase());
}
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
