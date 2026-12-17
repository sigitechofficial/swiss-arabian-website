import type { CustomerOrderState } from "@/features/orders/utils/orderStatus";
import { apiGet, apiPost, apiPut } from "@/lib/api/apiClient";
import { ApiClientError, CLIENT_ERROR_CODES } from "@/lib/api/apiError";
import type { DeliveryMethodOption } from "@/features/checkout/types/checkout";
import { mapProductDetail, type ApiProductDetailData } from "@/features/catalog/api/catalog.service";
import type { ProductDetail } from "@/features/catalog/types/product";

import type {
  PlanProduct,
  PublicSubscriptionConsent,
  SubscriptionConsentKind,
  PublicSubscriptionPlan,
  RegisterSubscriptionBody,
  StorefrontSubscriptionSettings,
  SubscriptionAudience,
  SubscriptionDeliveryAddresses,
  SubscriptionDetail,
  SubscriptionDiscountPreview,
  SubscriptionQueueView,
  SubscriptionSummary,
  MySubscriptionsView,
  PaymentMethodAgreement,
  SubscriberBenefitsView,
  EarlyAccessLaunch,
} from "../types/subscription.types";

/**
 * Every subscription call names the market of the address the website runs on
 * (`useSubscriptionMarket`). The backend refuses another market with
 * `STOREFRONT_MARKET_MISMATCH`; nothing here substitutes a market.
 */
function zoneQuery(zoneCode: string): string {
  return `zoneCode=${encodeURIComponent(zoneCode)}`;
}

/** A list answer without its `items` array is not the API contract: fail, never show "none". */
function itemsOf<T>(data: { items?: T[] } | null | undefined): T[] {
  if (!data || !Array.isArray(data.items)) {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data.items;
}

/**
 * The market's effective subscription settings. `languageCode` asks for the
 * programme name in the page's language (the backend falls back to the
 * market's default language, then English).
 */
export async function getSubscriptionSettings(
  zoneCode: string,
  languageCode: string,
): Promise<StorefrontSubscriptionSettings> {
  const params = new URLSearchParams({ zoneCode, languageCode });
  const data = await apiGet<StorefrontSubscriptionSettings>(`/storefront/subscription-settings?${params.toString()}`, {
    skipAuth: true,
  });
  if (!data || typeof data.enabled !== "boolean") {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data;
}

export async function listSubscriptionPlans(zoneCode: string): Promise<PublicSubscriptionPlan[]> {
  const data = await apiGet<{ items: PublicSubscriptionPlan[] }>(
    `/storefront/subscription-plans?${zoneQuery(zoneCode)}`,
    { skipAuth: true },
  );
  return itemsOf(data);
}

export async function getSubscriptionPlan(
  planCode: string,
  zoneCode: string,
): Promise<PublicSubscriptionPlan> {
  return apiGet<PublicSubscriptionPlan>(
    `/storefront/subscription-plans/${encodeURIComponent(planCode)}?${zoneQuery(zoneCode)}`,
    { skipAuth: true },
  );
}

export async function listPlanProducts(
  planCode: string,
  zoneCode: string,
  audience?: SubscriptionAudience,
): Promise<PlanProduct[]> {
  const audienceQuery = audience ? `&audience=${encodeURIComponent(audience)}` : "";
  const data = await apiGet<{ items: PlanProduct[] }>(
    `/storefront/subscription-plans/${encodeURIComponent(planCode)}/products?${zoneQuery(zoneCode)}${audienceQuery}`,
    { skipAuth: true },
  );
  return itemsOf(data);
}

/**
 * The market's published consent of one kind: REGISTRATION (the subscription agreement, at
 * sign-up) or CARD_MANDATE (the authorisation to charge the saved card, at the payment step and
 * when the card is replaced). Each is its own versioned document (decision 7a).
 */
export async function getSubscriptionConsent(
  zoneCode: string,
  kind: SubscriptionConsentKind = "REGISTRATION",
  /** The plan being signed up for: texts may name its name and price (filled by the server). */
  planCode?: string | null,
): Promise<PublicSubscriptionConsent> {
  const plan = planCode?.trim() ? `&planCode=${encodeURIComponent(planCode.trim())}` : "";
  return apiGet<PublicSubscriptionConsent>(
    `/storefront/subscription-consent?${zoneQuery(zoneCode)}&kind=${kind}${plan}`,
    { skipAuth: true },
  );
}

export async function registerSubscription(
  body: RegisterSubscriptionBody,
  idempotencyKey: string,
): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>("/storefront/subscriptions", body, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
}

/** What a subscription discount code gives on this plan; SUB_DISCOUNT_* when it can't be used. */
export async function previewSubscriptionDiscount(body: {
  zoneCode: string;
  planCode: string;
  code: string;
}): Promise<SubscriptionDiscountPreview> {
  return apiPost<SubscriptionDiscountPreview>("/storefront/subscriptions/discount/preview", body);
}

export async function listMySubscriptions(zoneCode: string): Promise<SubscriptionSummary[]> {
  return (await listMySubscriptionsView(zoneCode)).items;
}

/** The list with the customer's clock time and, in QA, the test clock they are on. */
export async function listMySubscriptionsView(zoneCode: string): Promise<MySubscriptionsView> {
  const data = await apiGet<MySubscriptionsView>(`/storefront/subscriptions/me?${zoneQuery(zoneCode)}`);
  return {
    items: itemsOf(data),
    clockNow: data?.clockNow ?? null,
    testClock: data?.testClock ?? null,
  };
}

/**
 * The shopper's subscriber status in this market and the subscriber benefits there
 * (signed-in shoppers only). A subscriber is a shopper with an ACTIVE subscription in this market.
 */
export async function getMySubscriberBenefits(zoneCode: string): Promise<SubscriberBenefitsView> {
  const data = await apiGet<SubscriberBenefitsView>(`/storefront/subscriber-benefits/me?${zoneQuery(zoneCode)}`);
  if (!data?.subscriber || typeof data.subscriber.isSubscriber !== "boolean" || !Array.isArray(data.benefits)) {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data;
}

function earlyAccessQuery(zoneCode: string, language: string): string {
  const params = new URLSearchParams({ zoneCode });
  if (language) params.set("locale", language);
  return params.toString();
}

/**
 * The launches this subscriber may buy before their public date in this market (signed in only),
 * each with its product. Empty for everyone else.
 */
export async function getMyEarlyAccess(
  zoneCode: string,
  language: string,
): Promise<Array<EarlyAccessLaunch & { product: ProductDetail }>> {
  const data = await apiGet<{
    items?: Array<EarlyAccessLaunch & { product?: ApiProductDetailData | null }>;
  }>(`/storefront/subscriber-benefits/early-access?${earlyAccessQuery(zoneCode, language)}`);
  if (!data || !Array.isArray(data.items)) {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data.items.flatMap((item) => {
    const product = item.product ? mapProductDetail(item.product) : null;
    return product
      ? [{ launchId: item.launchId, publicAt: item.publicAt, earlyAccessFrom: item.earlyAccessFrom, product }]
      : [];
  });
}

/**
 * One launch's product page for a subscriber who may buy it early (signed in only). The backend
 * answers 404 EARLY_ACCESS_NOT_OPEN to everyone else and outside the window.
 */
export async function getEarlyAccessProduct(
  slug: string,
  zoneCode: string,
  language: string,
): Promise<(ProductDetail & { earlyAccess: EarlyAccessLaunch }) | null> {
  const data = await apiGet<ApiProductDetailData & { earlyAccess?: EarlyAccessLaunch }>(
    `/storefront/subscriber-benefits/early-access/products/${encodeURIComponent(slug)}?${earlyAccessQuery(zoneCode, language)}`,
  );
  const product = data ? mapProductDetail(data) : null;
  if (!product || !data.earlyAccess) return null;
  return { ...product, earlyAccess: data.earlyAccess };
}

export async function getMySubscription(id: string, zoneCode: string): Promise<SubscriptionDetail> {
  return apiGet<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}?${zoneQuery(zoneCode)}`,
  );
}

export async function getSubscriptionQueue(
  id: string,
  zoneCode: string,
): Promise<SubscriptionQueueView> {
  return apiGet<SubscriptionQueueView>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/queue?${zoneQuery(zoneCode)}`,
  );
}

export async function replaceSubscriptionQueue(
  id: string,
  zoneCode: string,
  variantIds: string[],
): Promise<SubscriptionQueueView> {
  return apiPut<SubscriptionQueueView>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/queue`,
    { zoneCode, variantIds },
  );
}

export async function changeSelectionMode(
  id: string,
  zoneCode: string,
  mode: RegisterSubscriptionBody["mode"],
  /** Pick my own: the fragrances in month order, saved with the switch (U132). */
  variantIds?: string[],
): Promise<SubscriptionDetail> {
  return apiPut<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/selection-mode`,
    variantIds ? { zoneCode, mode, variantIds } : { zoneCode, mode },
  );
}

export type SubscriptionCheckoutState =
  | "NOT_STARTED"
  | "PROCESSING"
  | "REQUIRES_CUSTOMER_ACTION"
  | "FAILED"
  | "RECONCILIATION_REQUIRED"
  | "SUCCESS";

export type SubscriptionCheckoutView = {
  subscriptionId: string;
  cycleReference: string | null;
  chargeMode: string | null;
  status: string;
  billingEnabled: boolean;
  currencyCode: string;
  amount: string;
  shippingAmount: string;
  monthlyTotal: string;
  /** The discount code's amount off the first box (null until the first month is claimed). */
  discountAmount?: string | null;
  /** The market payment account's key, whatever its mode. Used as given (never filtered by prefix). */
  publishableKey: string | null;
  /** The provider of the market's subscription payment account. */
  providerCode: string;
  /** What the shopper does to pay (see `CustomerPaymentStep`). */
  customerPaymentStep?: CustomerPaymentStep;
  /** The account's mode, shown to the shopper as a test-payment notice. */
  testMode: boolean;
  clientSecret: string | null;
  /** The gateway's own page for the first payment (`REDIRECT` only, D170). */
  redirectUrl?: string | null;
  paymentState: SubscriptionCheckoutState;
  /**
   * The first payment failed before the provider created it (no money could move): the
   * shopper's next submit starts it again. Absent on an older backend (treated as false).
   */
  canRetryPayment?: boolean;
  orderId?: string | null;
  orderNumber?: string | null;
  /**
   * Where the first box's order is for its customer, from the server's shared rule (verification V23):
   * the tracker reads its step, never the old order status.
   */
  customerState?: CustomerOrderState | null;
  orderState?: "CONFIRMED" | "PENDING" | "NONE" | null;
};

export type BeginSubscriptionCheckoutBody = {
  zoneCode: string;
  recurringUseAccepted: true;
  consentTextVersion: string;
  /** Hash of the card authorisation exactly as shown. */
  consentTextHash: string;
  deliveryMethodCode: string;
  /** D170: where a gateway's own page sends the shopper back (`REDIRECT` gateways). */
  returnUrl?: string;
};

export async function listSubscriptionDeliveryMethods(
  zoneCode: string,
  countryCode: string,
): Promise<DeliveryMethodOption[]> {
  const params = new URLSearchParams({ zoneCode, countryCode });
  const data = await apiGet<DeliveryMethodOption[]>(`/storefront/subscriptions/delivery-methods?${params.toString()}`);
  if (!Array.isArray(data)) {
    throw new ApiClientError(200, { code: CLIENT_ERROR_CODES.unexpectedResponse });
  }
  return data;
}

export async function beginSubscriptionCheckout(
  id: string,
  body: BeginSubscriptionCheckoutBody,
): Promise<SubscriptionCheckoutView> {
  return apiPost<SubscriptionCheckoutView>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/checkout`,
    body,
  );
}

export async function readSubscriptionCheckout(
  id: string,
  zoneCode: string,
): Promise<SubscriptionCheckoutView> {
  return apiGet<SubscriptionCheckoutView>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/checkout?${zoneQuery(zoneCode)}`,
  );
}

export async function pauseSubscription(
  id: string,
  zoneCode: string,
  options: { reason?: string; months?: number } = {},
): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/pause`,
    { zoneCode, ...(options.reason ? { reason: options.reason } : {}), ...(options.months ? { months: options.months } : {}) },
  );
}

/** The customer's saved addresses this subscription can deliver to (the market's country). */
export async function listSubscriptionAddresses(id: string, zoneCode: string): Promise<SubscriptionDeliveryAddresses> {
  return apiGet<SubscriptionDeliveryAddresses>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/addresses?${zoneQuery(zoneCode)}`,
  );
}

/** Sends later boxes to another of those addresses (a box already ordered keeps its address). */
export async function changeSubscriptionAddress(id: string, zoneCode: string, customerAddressId: string): Promise<SubscriptionDetail> {
  return apiPut<SubscriptionDetail>(`/storefront/subscriptions/${encodeURIComponent(id)}/address`, { zoneCode, customerAddressId });
}

/** N5: moves the next charge to another day within the market's limit (later months follow). */
export async function moveSubscriptionChargeDate(id: string, zoneCode: string, days: number): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(`/storefront/subscriptions/${encodeURIComponent(id)}/move-date`, { zoneCode, days });
}

export async function resumeSubscription(id: string, zoneCode: string): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/resume`,
    { zoneCode },
  );
}

export async function skipSubscriptionMonth(
  id: string,
  zoneCode: string,
  idempotencyKey: string,
  cycleNumber?: number,
): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/skip`,
    { zoneCode, ...(cycleNumber ? { cycleNumber } : {}) },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
}

export async function confirmSubscriptionPaymentMethod(
  id: string,
  body: { zoneCode: string; instrumentId: string },
): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment-method/confirm`,
    body,
  );
}

/**
 * What the shopper does in the browser to pay or save a card, as the payment provider declares:
 * `CARD_FORM` (the provider's card form, with a client secret), `REDIRECT` (the provider's own page,
 * `redirectUrl`, then back to this website, D170) or `NONE` (the provider confirms on the server,
 * e.g. the dev-only test payment; no card form is shown).
 */
export type CustomerPaymentStep = "CARD_FORM" | "REDIRECT" | "NONE";

export type SubscriptionPaymentMethodSetup = {
  subscriptionId: string;
  instrumentId: string;
  status: string;
  providerCode: string;
  /** The card form's secret (`CARD_FORM` only). */
  clientSecret: string | null;
  publishableKey: string | null;
  customerPaymentStep?: CustomerPaymentStep;
  /** The gateway's own page to save the card on (`REDIRECT` only). */
  redirectUrl?: string | null;
};

/**
 * The agreement a replacement card is authorised under: the customer's own accepted agreement
 * (ACCEPTED), else the one in force for their plan (IN_FORCE). Its version and hash go back with
 * the setup.
 */
export async function getPaymentMethodAgreement(id: string, zoneCode: string): Promise<PaymentMethodAgreement> {
  return apiGet<PaymentMethodAgreement>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment-method/agreement?${zoneQuery(zoneCode)}`,
  );
}

export async function startSubscriptionPaymentMethod(
  id: string,
  body: {
    zoneCode: string;
    recurringUseAccepted: true;
    consentTextVersion: string;
    consentTextHash: string;
    /** D170: where a gateway's own page sends the shopper back (`REDIRECT` gateways). */
    returnUrl?: string;
  },
): Promise<SubscriptionPaymentMethodSetup> {
  return apiPost<SubscriptionPaymentMethodSetup>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment-method/setup`,
    body,
  );
}

export async function retrySubscriptionPayment(id: string, zoneCode: string): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment/retry`,
    { zoneCode },
  );
}

/** A renewal payment the bank wants the shopper to authenticate (3-D Secure). */
export type RenewalAuthenticationSession = {
  cycleNumber: number;
  providerCode: string;
  /** `CARD_FORM` (Stripe.js with the client secret) or `REDIRECT` (the gateway's page). */
  customerPaymentStep?: CustomerPaymentStep;
  publishableKey: string | null;
  clientSecret: string | null;
  /** The gateway's own page for the bank check (`REDIRECT` only, D170). */
  redirectUrl?: string | null;
  /**
   * F58: set when the payment is confirmed again with the saved card (Stripe's off-session
   * `authentication_required`); the bank's check shows during that confirmation.
   */
  paymentMethodId?: string | null;
};

export async function startRenewalAuthentication(
  id: string,
  zoneCode: string,
  /** D170: where a gateway's own page sends the shopper back (`REDIRECT` gateways). */
  returnUrl?: string,
): Promise<RenewalAuthenticationSession> {
  return apiPost<RenewalAuthenticationSession>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment/authentication`,
    returnUrl ? { zoneCode, returnUrl } : { zoneCode },
  );
}

/** The backend reconciles the payment with the provider; the browser's result is never trusted. */
export async function completeRenewalAuthentication(id: string, zoneCode: string): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/payment/authentication/complete`,
    { zoneCode },
  );
}

export async function cancelSubscription(
  id: string,
  zoneCode: string,
  options: { reasonCode?: string | null; reason?: string | null } = {},
): Promise<SubscriptionDetail> {
  return apiPost<SubscriptionDetail>(
    `/storefront/subscriptions/${encodeURIComponent(id)}/cancel`,
    {
      zoneCode,
      ...(options.reasonCode ? { reasonCode: options.reasonCode } : {}),
      ...(options.reason?.trim() ? { reason: options.reason.trim() } : {}),
    },
  );
}
