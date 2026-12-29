import type { AdMeasurement } from "@/lib/analytics/adMeasurement";
import { shopperGet, shopperPost } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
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
  /** Sent only with marketing consent (server-side ad conversion). */
  adMeasurement?: AdMeasurement;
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

/**
 * The order this checkout placed, when "place order" got no answer (642); null when it has none. A server from before that
 * does not know the address: null too, and the checkout goes on as it did.
 */
export async function orderOfCheckout(checkoutSessionId: string): Promise<OrderResponse | null> {
  try {
    const found = await shopperGet<{ placed: boolean; order: OrderResponse | null }>(
      `/storefront/orders/by-checkout/${encodeURIComponent(checkoutSessionId)}?${buildContextParams().toString()}`,
    );
    return found?.placed ? found.order : null;
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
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

/**
 * Whether the platform says the order is paid although paying it ended with an error on the page (643): asked a few times,
 * because the provider's own message can come a moment later. Not known (offline) is "no": the error stays.
 */
export async function paidAfterAll(orderId: string, waits: readonly number[] = [0, 1500, 3000]): Promise<boolean> {
  for (const wait of waits) {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    const status = await getPaymentStatus(orderId).then(
      (res) => res.orderPaymentStatus,
      () => null,
    );
    if (isPaidStatus(status)) return true;
  }
  return false;
}

const TERMINAL_SUCCESS = new Set(["PAID", "AUTHORIZED"]);

/** The platform says the order is paid (or its payment authorized): nothing is left to pay. */
export function isPaidStatus(status: string | null | undefined): boolean {
  return TERMINAL_SUCCESS.has((status ?? "").toUpperCase());
}
/** Both payment guides list CANCELLED as terminal; the reference omitted it. */
const TERMINAL_FAILURE = new Set(["FAILED", "DECLINED", "CANCELLED"]);

/** Per order: whether it already said "failed" when the latest Pay was pressed. */
const failedBeforePay = new Map<string, Promise<boolean>>();

/**
 * Call when the shopper presses Pay on a placed order. After a refused try the order keeps saying
 * "failed" until the next answer, so without this a second try was closed by the first one's answer
 * the moment its bank step opened.
 */
export function notePaymentTry(orderId: string): void {
  failedBeforePay.set(
    orderId,
    getPaymentStatus(orderId).then(
      (res) => TERMINAL_FAILURE.has(res.orderPaymentStatus?.toUpperCase() ?? ""),
      () => false,
    ),
  );
}

/**
 * Payment is confirmed by the provider webhook, never by the browser redirect
 * (or a gateway's `success=true` query param), so poll the backend. Defaults
 * follow the Paymob brief: every ~2.5s, up to 12 times (~30s, same window the
 * Stripe guide uses).
 *
 * A failure that was there before this try (`notePaymentTry`) is not this try's answer: it is only
 * given once the attempts run out. `signal` stops the asking (the shopper closed the step).
 */
export async function pollUntilPaymentSettles(
  orderId: string,
  { attempts = 12, delayMs = 2500, signal }: { attempts?: number; delayMs?: number; signal?: AbortSignal } = {},
): Promise<{ success: boolean; status: string }> {
  let oldFailure = (await failedBeforePay.get(orderId)) ?? false;
  let last = "TIMEOUT";
  for (let attempt = 0; attempt < attempts && !signal?.aborted; attempt++) {
    try {
      const res = await getPaymentStatus(orderId);
      const status = res.orderPaymentStatus?.toUpperCase() ?? "";
      if (TERMINAL_SUCCESS.has(status)) return { success: true, status };
      if (!TERMINAL_FAILURE.has(status)) {
        oldFailure = false;
        last = "TIMEOUT";
      } else if (!oldFailure) return { success: false, status };
      else last = status;
    } catch {
      // Transient — keep polling.
    }
    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return { success: false, status: last };
}

/** Why a placed order takes no thank-you page offer (UAE-G1467). */
export type OrderAddOnClosedReason =
  | "OFF"
  | "NO_PRODUCTS"
  | "WINDOW_CLOSED"
  | "ORDER_NOT_CONFIRMED"
  | "ORDER_SHIPPING"
  | "ADD_ON_ORDER";

export type OrderAddOnOffersResponse = {
  open: boolean;
  reason: OrderAddOnClosedReason | null;
  /** When the offer closes (ISO). */
  closesAt: string | null;
  currency?: string | null;
  /** Listing cards, as GET /storefront/catalog/products sends them. */
  products: unknown[];
};

/** The thank-you page offer for a placed order: the products it can still take (UAE-G1467). */
export async function getOrderAddOnOffers(orderId: string): Promise<OrderAddOnOffersResponse> {
  return shopperGet<OrderAddOnOffersResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/add-on-offers?${buildGuestParam().toString()}`,
  );
}

export type AddOrderAddOnResponse = {
  /** The linked order just placed, as "place order" answers. */
  order: OrderResponse;
  /** The first order's payment method, to pay the linked order with. */
  payment: {
    paymentMethodId: string | null;
    zonePaymentMethodId: string | null;
    providerCode: string | null;
  };
};

/**
 * Adds an offered product to a placed order: places a linked order with the same contact, address, delivery and
 * payment method (it ships with the first one, no delivery fee). The same key answers with the same order.
 */
export async function addOrderAddOn(
  orderId: string,
  body: {
    items: Array<{ productId: string; variantId?: string; quantity: number }>;
    idempotencyKey: string;
  },
): Promise<AddOrderAddOnResponse> {
  return shopperPost<AddOrderAddOnResponse>(
    `/storefront/orders/${encodeURIComponent(orderId)}/add-ons?${buildContextParams().toString()}`,
    body,
  );
}
