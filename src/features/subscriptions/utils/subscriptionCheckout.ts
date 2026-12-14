import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import type { BeginSubscriptionCheckoutBody, SubscriptionCheckoutView } from "../api/subscription.api";
import { formatMoney } from "@/lib/format/money";

/**
 * The plan's checkout. With `agreementId` it continues that unpaid sign-up
 * (`?agreement=`): the account page's "continue checkout" and a register
 * answered `SUB_PENDING_SIGNUP_EXISTS` both land here.
 */
export function subscriptionCheckoutPath(planCode: string, agreementId?: string | null): string {
  const path = `/subscriptions/${encodeURIComponent(planCode)}/checkout`;
  const id = agreementId?.trim();
  return id ? `${path}?agreement=${encodeURIComponent(id)}` : path;
}

export function beginCheckoutBody(input: {
  zoneCode: string;
  consentTextVersion: string;
  /** Hash of the card authorisation exactly as shown. */
  consentTextHash: string;
  recurringUseAccepted: boolean;
  deliveryMethodCode: string;
}): BeginSubscriptionCheckoutBody | null {
  const zoneCode = input.zoneCode.trim();
  const consentTextVersion = input.consentTextVersion.trim();
  const consentTextHash = input.consentTextHash.trim();
  const deliveryMethodCode = input.deliveryMethodCode.trim();
  if (input.recurringUseAccepted !== true || !zoneCode || !consentTextVersion || !consentTextHash || !deliveryMethodCode) return null;
  return { zoneCode, recurringUseAccepted: true, consentTextVersion, consentTextHash, deliveryMethodCode };
}

export function subscriptionDeliveryChoices<T extends { estimatedFee: string | null }>(
  methods: T[],
  shippingAmount: string | null | undefined,
): T[] {
  // The plan's shipping amount: 0 → "0" (shown as Free), missing → null (no price shown).
  const trimmed = shippingAmount?.trim() ?? "";
  const fee = Number(trimmed);
  const estimatedFee = trimmed !== "" && Number.isFinite(fee) ? (fee > 0 ? trimmed : "0") : null;
  return methods.map((method) => ({ ...method, estimatedFee }));
}

/**
 * Refresh reads first. POST only when that read has no PaymentIntent yet: a payment not
 * started, or one the backend says can start again (it failed before the provider created it).
 * A retry is the shopper's own new submit, so an earlier POST in this tab does not block it.
 */
export function shouldBeginSubscriptionCheckout(input: {
  alreadyPosted: boolean;
  view: SubscriptionCheckoutView | null;
}): boolean {
  if (!input.view) return false;
  if (input.view.clientSecret) return false;
  if (input.view.status === "ACTIVE") return false;
  if (subscriptionCheckoutCanRetry(input.view)) return true;
  if (input.alreadyPosted) return false;
  return input.view.paymentState === "NOT_STARTED";
}

/** The first payment failed before the provider created it: the shopper may submit again. */
export function subscriptionCheckoutCanRetry(view: {
  paymentState: string;
  canRetryPayment?: boolean;
  clientSecret?: string | null;
}): boolean {
  return view.paymentState === "FAILED" && view.canRetryPayment === true && !view.clientSecret;
}

export function subscriptionCheckoutSucceeded(view: {
  paymentState: string;
  status: string;
}): boolean {
  return view.paymentState === "SUCCESS" && view.status === "ACTIVE";
}

export function subscriptionPayToday(
  view: {
    currencyCode: string;
    amount: string;
    shippingAmount: string;
    monthlyTotal: string;
  },
  t: Translator = englishTranslator,
  /** A subscription discount code's amount off this box (2026-12-01). */
  discountAmount?: string | null,
): { subscription: string; shipping: string; discount: string | null; payToday: string; monthly: string } {
  const currency = view.currencyCode.trim().toUpperCase();
  const shippingAmount = Number(view.shippingAmount);
  const discount = Number(discountAmount ?? 0);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const monthly = Number(view.monthlyTotal);
  return {
    subscription: formatMoney(view.amount, currency),
    shipping: Number.isFinite(shippingAmount) && shippingAmount > 0 ? formatMoney(view.shippingAmount, currency) : t("subs.included"),
    discount: hasDiscount ? `−${formatMoney(discount, currency)}` : null,
    // Minor units are at most 3 decimals: rounding to them keeps the subtraction exact.
    payToday: hasDiscount
      ? formatMoney(Math.round((monthly - discount) * 1000) / 1000, currency)
      : formatMoney(view.monthlyTotal, currency),
    monthly: formatMoney(view.monthlyTotal, currency),
  };
}

export function lockedCheckoutAddress(agreementAddressId: string | null | undefined): {
  locked: boolean;
  addressId: string | null;
} {
  const addressId = agreementAddressId?.trim() || null;
  return addressId ? { locked: true, addressId } : { locked: false, addressId: null };
}

export function subscriptionCheckoutResultCopy(
  view: {
    paymentState: string;
    status: string;
    canRetryPayment?: boolean;
    clientSecret?: string | null;
  },
  t: Translator = englishTranslator,
): string {
  if (subscriptionCheckoutSucceeded(view)) return t("subs.checkout.result.activated");
  if (view.paymentState === "SUCCESS") return t("subs.checkout.result.received");
  if (view.paymentState === "PROCESSING" || view.paymentState === "REQUIRES_CUSTOMER_ACTION") {
    return t("subs.checkout.result.processing");
  }
  if (subscriptionCheckoutCanRetry(view)) return t("subs.checkout.result.retry");
  if (view.paymentState === "FAILED") return t("subs.checkout.result.failed");
  if (view.paymentState === "RECONCILIATION_REQUIRED") return t("subs.checkout.result.review");
  return t("subs.checkout.result.confirmCard");
}

/**
 * D170: the first payment is taken on the gateway's own page (customerPaymentStep REDIRECT) and the
 * shopper has not paid there yet: the page to send them to, else null (paid, failed, being settled,
 * or a card-form / server-confirmed gateway).
 */
export function gatewayPaymentPage(
  view: Pick<SubscriptionCheckoutView, "customerPaymentStep" | "redirectUrl" | "paymentState"> | null | undefined,
): string | null {
  if (view?.customerPaymentStep !== "REDIRECT") return null;
  if (view.paymentState !== "NOT_STARTED" && view.paymentState !== "REQUIRES_CUSTOMER_ACTION") return null;
  return view.redirectUrl?.trim() || null;
}
