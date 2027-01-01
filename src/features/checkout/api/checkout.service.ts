import type { ProviderText } from "../utils/providerText";
import type { CardFormEvent } from "../utils/cardFormIssue";
import { shopperGet, shopperPost, shopperDelete } from "@/lib/api/apiClient";
import { storefrontContextQuery } from "@/lib/storefront/context";
import type {
  CheckoutAddressSnapshot,
  CheckoutMarketingChannel,
  CheckoutAnswers,
  CheckoutSessionResponse,
  DeliveryMethodOption,
  GuestContact,
  PaymentMethodOption,
} from "../types/checkout";
import type { PickupPointSearch, PickupPointsResult } from "../types/pickupPoint";

/**
 * The market context of a checkout call. Who the shopper is (session or guest token) is added by
 * the API client when the call is sent (`shopper*` calls, UAE-G911), never here.
 */
function buildContextParams(): URLSearchParams {
  return new URLSearchParams(storefrontContextQuery());
}

/** Same as buildContextParams: sessions also store the context; the channel still goes on the URL. */
function buildGuestParam(): URLSearchParams {
  return buildContextParams();
}

type CreateFromCartDto = {
  cartId: string;
  customerAddressId?: string;
  guestContact?: GuestContact;
};

/**
 * POST /storefront/checkout/from-cart — creates a session, or resumes the
 * existing active one for this cart (which does NOT re-read a changed cart).
 */
export async function createCheckoutFromCart(
  dto: CreateFromCartDto,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/from-cart?${buildContextParams().toString()}`,
    dto,
  );
}

export async function getCheckoutSession(
  checkoutSessionId: string,
): Promise<CheckoutSessionResponse> {
  return shopperGet<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}?${buildGuestParam().toString()}`,
  );
}

/** Empty until the zone resolves — callers show a retry state rather than failing. */
export async function listDeliveryMethods(
  checkoutSessionId: string,
): Promise<DeliveryMethodOption[]> {
  const data = await shopperGet<DeliveryMethodOption[] | null>(
    `/storefront/checkout/${checkoutSessionId}/delivery-methods?${buildGuestParam().toString()}`,
  );
  return Array.isArray(data) ? data : [];
}

export async function selectDeliveryMethod(
  checkoutSessionId: string,
  deliveryMethodId: string,
  /** The point to collect from; left out, the one chosen before for this method stays. */
  pickupPointId?: string | null,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/delivery-method?${buildGuestParam().toString()}`,
    { deliveryMethodId, ...(pickupPointId ? { pickupPointId } : {}) },
  );
}

/** POST …/pickup-points: the points to collect from (a body, so the shopper's place is in no address log). */
export async function findPickupPoints(
  checkoutSessionId: string,
  search: PickupPointSearch,
): Promise<PickupPointsResult> {
  return shopperPost<PickupPointsResult>(
    `/storefront/checkout/${checkoutSessionId}/pickup-points?${buildGuestParam().toString()}`,
    search,
  );
}

/**
 * POST /storefront/checkout/:id/methods — the delivery and payment methods in one request, the
 * server rebuilding the totals and offers once (QA-123: chosen one after the other, the two
 * requests cost ~1.6 s before the card form could load). Either may be omitted, not both.
 */
export async function selectCheckoutMethods(
  checkoutSessionId: string,
  methods: {
    deliveryMethodId?: string | null;
    pickupPointId?: string | null;
    paymentMethodId?: string | null;
  },
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/methods?${buildGuestParam().toString()}`,
    {
      ...(methods.deliveryMethodId
        ? { deliveryMethodId: methods.deliveryMethodId }
        : {}),
      ...(methods.pickupPointId
        ? { pickupPointId: methods.pickupPointId }
        : {}),
      ...(methods.paymentMethodId
        ? { paymentMethodId: methods.paymentMethodId }
        : {}),
    },
  );
}

/**
 * POST /storefront/checkout/:id/contact — a guest's email and phone before the order is placed (UAE-G1440). Only when the
 * session says `keepsContact`. A key left out stays as it is; an empty one is taken out.
 */
export async function saveCheckoutContact(
  checkoutSessionId: string,
  contact: { email?: string; phone?: string; countryCode?: string },
): Promise<{ saved: boolean }> {
  return shopperPost<{ saved: boolean }>(
    `/storefront/checkout/${checkoutSessionId}/contact?${buildGuestParam().toString()}`,
    contact,
  );
}

type PaymentMethodsPayload =
  | PaymentMethodOption[]
  | { items?: PaymentMethodOption[]; paymentMethods?: PaymentMethodOption[] }
  | null;

export async function listPaymentMethods(
  checkoutSessionId: string,
): Promise<PaymentMethodOption[]> {
  const data = await shopperGet<PaymentMethodsPayload>(
    `/storefront/checkout/${checkoutSessionId}/payment-methods?${buildGuestParam().toString()}`,
  );
  if (Array.isArray(data)) return data;
  return data?.items ?? data?.paymentMethods ?? [];
}

export type TabbyPrescoreResponse = {
  providerCode: "tabby";
  available: boolean;
  rejectionReason: string | null;
  /** Tabby's wording to show when unavailable, per language (English always). */
  message: ProviderText | null;
};

/**
 * POST …/payment-methods/tabby/prescore — can this shopper pay with Tabby for
 * this total? Creates nothing. The backend answers `available: true` on any
 * error, so only an explicit rejection hides Tabby.
 */
export async function prescoreTabby(
  checkoutSessionId: string,
  contact: { email?: string; phone?: string } = {},
): Promise<TabbyPrescoreResponse> {
  return shopperPost<TabbyPrescoreResponse>(
    `/storefront/checkout/${checkoutSessionId}/payment-methods/tabby/prescore?${buildGuestParam().toString()}`,
    contact,
  );
}

export type TamaraPrecheckResponse = {
  providerCode?: "tamara";
  available: boolean;
  rejectionReason?: string | null;
  /** Tamara's wording to show when unavailable. */
  messageEn?: string | null;
  messageAr?: string | null;
  /** Same wording, Tabby-style; read when the flat fields are missing. */
  message?: ProviderText | null;
};

/**
 * POST …/payment-methods/tamara/precheck — can this shopper pay with Tamara
 * for this total? Creates nothing. Only an explicit `available: false` hides
 * Tamara; a failed request keeps it shown.
 */
export async function precheckTamara(
  checkoutSessionId: string,
  contact: { email?: string; phone?: string } = {},
): Promise<TamaraPrecheckResponse> {
  return shopperPost<TamaraPrecheckResponse>(
    `/storefront/checkout/${checkoutSessionId}/payment-methods/tamara/precheck?${buildGuestParam().toString()}`,
    contact,
  );
}

export async function selectPaymentMethod(
  checkoutSessionId: string,
  paymentMethodId: string,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/payment-method?${buildGuestParam().toString()}`,
    { paymentMethodId },
  );
}

export type SetAddressDto = {
  /** Saved shipping address — shipping only. */
  customerAddressId?: string;
  /** New / guest shipping snapshot — shipping only. */
  addressSnapshot?: CheckoutAddressSnapshot;
  /** Copy shipping → billing. */
  billingSameAsShipping?: boolean;
  billingCustomerAddressId?: string;
  /** Explicit billing when it differs from shipping. */
  billingAddressSnapshot?: CheckoutAddressSnapshot;
};

export async function setCheckoutAddress(
  checkoutSessionId: string,
  dto: SetAddressDto,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/address?${buildGuestParam().toString()}`,
    dto,
  );
}

/**
 * The country the order goes to, for a market that delivers to several countries (UAE-G825): the
 * same address endpoint with the country only. The session's country decides its delivery and
 * payment methods, tax and duties, so it is set as soon as the shopper chooses it; the full address
 * follows on Place order.
 */
export async function setCheckoutDestination(
  checkoutSessionId: string,
  countryCode: string,
): Promise<CheckoutSessionResponse> {
  return setCheckoutPlace(checkoutSessionId, { countryCode });
}

/**
 * Where the order goes, before the whole address is given: for a market that hides payment methods by
 * region or city. The full address still follows on Place order.
 */
export async function setCheckoutPlace(
  checkoutSessionId: string,
  addressSnapshot: Partial<CheckoutAddressSnapshot>,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/address?${buildGuestParam().toString()}`,
    { addressSnapshot },
  );
}

/**
 * POST …/answers — saves the shopper's answers to the market's checkout
 * questions (values are trimmed; an empty string clears an answer). A missing
 * required or invalid answer comes back as a validation issue, not an error.
 */
export async function setCheckoutAnswers(
  checkoutSessionId: string,
  answers: CheckoutAnswers,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/answers?${buildGuestParam().toString()}`,
    { answers },
  );
}

/**
 * POST …/marketing — the marketing boxes the shopper ticked (none: an earlier choice is cleared).
 * They become consent when the order is placed.
 */
export async function setCheckoutMarketing(
  checkoutSessionId: string,
  channels: readonly CheckoutMarketingChannel[],
): Promise<{ channels: CheckoutMarketingChannel[] }> {
  return shopperPost<{ channels: CheckoutMarketingChannel[] }>(
    `/storefront/checkout/${checkoutSessionId}/marketing?${buildGuestParam().toString()}`,
    { channels: [...channels] },
  );
}

/** A 200 here does not mean valid — read `validation.isValid`. */
export async function validateCheckout(
  checkoutSessionId: string,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/validate?${buildGuestParam().toString()}`,
    {},
  );
}

/** Cancels the session; the cart survives and can start a new checkout. */
export async function cancelCheckout(
  checkoutSessionId: string,
  reason?: string,
): Promise<CheckoutSessionResponse> {
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/cancel?${buildGuestParam().toString()}`,
    reason ? { reason } : {},
  );
}

export async function applyCheckoutGiftCard(
  checkoutSessionId: string,
  code: string,
  amount?: string,
): Promise<CheckoutSessionResponse> {
  const body: Record<string, string> = { code: code.trim() };
  if (amount?.trim()) body.amount = amount.trim();
  return shopperPost<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/gift-cards?${buildGuestParam().toString()}`,
    body,
  );
}

export async function removeCheckoutGiftCard(
  checkoutSessionId: string,
  usageId: string,
): Promise<CheckoutSessionResponse> {
  return shopperDelete<CheckoutSessionResponse>(
    `/storefront/checkout/${checkoutSessionId}/gift-cards/${encodeURIComponent(usageId)}?${buildGuestParam().toString()}`,
  );
}

/** Pay with store credit, or stop. The server works out how much the order uses. */
export async function setCheckoutStoreCredit(
  checkoutSessionId: string,
  use: boolean,
): Promise<CheckoutSessionResponse> {
  const path = `/storefront/checkout/${checkoutSessionId}/store-credit?${buildGuestParam().toString()}`;
  return use
    ? shopperPost<CheckoutSessionResponse>(path, {})
    : shopperDelete<CheckoutSessionResponse>(path);
}

/**
 * Why the backend could not open the card form (`ready: false`), so the page can say why and staff
 * can see it: no card-form provider chosen on the session, Paymob's wallet method (paid on
 * Paymob's page), a zero total, no payment account for this market, or the provider refused.
 */
export type InlineFormNotReadyReason =
  | "no_provider_selected"
  | "wallet_method"
  | "zero_total"
  | "no_account"
  | "provider_error"
  /** The method the shopper picked cannot be chosen for this checkout (same checks as saving the pick). */
  | "method_unavailable";

export type InlineFormResponse = {
  ready: boolean;
  /** Set when `ready` is false. */
  reason?: InlineFormNotReadyReason;
  provider?: "paymob" | "stripe";
  correlationId?: string;
  clientSecret?: string;
  publicKey?: string;
  publishableKey?: string;
  providerReference?: string | null;
  /** Integration account the session was opened with; sent back with the order. */
  accountId?: string | null;
  /** The open session took the new total (same client secret): the card form keeps what was typed. */
  amountUpdated?: boolean;
};

export async function openInlineForm(
  checkoutSessionId: string,
  returnUrl: string,
  options: {
    signal?: AbortSignal;
    /**
     * The method the shopper picked: the form is prepared for it while its save is still running
     * (UAE-G1181), after the same checks. Without it, the method saved on the checkout.
     */
    zonePaymentMethodId?: string | null;
  } = {},
): Promise<InlineFormResponse> {
  return shopperPost<InlineFormResponse>(
    `/storefront/checkout/${checkoutSessionId}/inline-form?${buildGuestParam().toString()}`,
    {
      returnUrl,
      ...(options.zonePaymentMethodId
        ? { zonePaymentMethodId: options.zonePaymentMethodId }
        : {}),
    },
    options.signal ? { signal: options.signal } : undefined,
  );
}

/** A card form failure, automatic retry or recovery, for the backend log (no card or personal data). */
export async function sendCardFormEvent(
  checkoutSessionId: string,
  event: CardFormEvent,
): Promise<void> {
  await shopperPost<unknown>(
    `/storefront/checkout/${checkoutSessionId}/card-form-events?${buildGuestParam().toString()}`,
    event,
    // Sent even when the page leaves right after (a redirect to a payment gateway).
    { keepalive: true },
  );
}
