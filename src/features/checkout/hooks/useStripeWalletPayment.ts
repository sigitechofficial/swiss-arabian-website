"use client";

import { useState } from "react";
import { useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import type { StripeExpressCheckoutElementConfirmEvent } from "@stripe/stripe-js";
import { clearPaymentState } from "../utils/checkoutSession";
import { checkoutHref } from "../utils/checkoutLocale";
import {
  confirmEmail,
  ignoreIfAlreadyOnSession,
  resolveStripeContact,
  stripeConfirmError,
  type StripeContact,
  type StripePayError,
} from "./useStripeCardPayment";

/**
 * Apple Pay / Google Pay through Stripe's Express Checkout Element (inside
 * `CheckoutElementsProvider`): sets the contact on the session, confirms
 * with the wallet event, then opens the order confirmation in the shopper's
 * language. The view renders the element and words `error` (a code, like card payments).
 *
 * With no order yet (the wallet confirmed before the order was placed), `placeOrder` places it
 * and the same wallet event pays it: the shopper's confirmation is never dropped. When no order
 * could be placed, the wallet sheet is told the payment failed (it never just times out with
 * "Payment Not Completed", Azure dev 2026-12-14) and the checkout shows why.
 */
export function useStripeWalletPayment({
  orderId,
  placeOrder,
  ...contactProps
}: StripeContact & {
  orderId: string | null | undefined;
  placeOrder?: () => Promise<string | null>;
}) {
  const checkoutState = useCheckoutElements();
  const [error, setError] = useState<StripePayError | null>(null);
  const [busy, setBusy] = useState(false);

  async function pay(event: StripeExpressCheckoutElementConfirmEvent) {
    if (checkoutState.type !== "success" || busy) {
      event.paymentFailed({ reason: "fail" });
      return;
    }
    const { checkout } = checkoutState;
    const contact = resolveStripeContact(contactProps);
    setBusy(true);
    setError(null);
    const payOrderId = orderId || (placeOrder ? await placeOrder() : null);
    if (!payOrderId) {
      event.paymentFailed({ reason: "fail" });
      setBusy(false);
      return;
    }
    try {
      if (contact.phone) {
        await ignoreIfAlreadyOnSession(() => checkout.updatePhoneNumber(contact.phone));
      }
      const billingAddress = contact.billingAddress;
      if (billingAddress?.name) {
        await ignoreIfAlreadyOnSession(() => checkout.updateBillingAddress(billingAddress));
      }
      const confirmResult = await checkout.confirm({
        redirect: "if_required",
        expressCheckoutConfirmEvent: event,
        ...confirmEmail(checkout, contact.email),
        ...(contact.phone ? { phoneNumber: contact.phone } : {}),
        ...(billingAddress ? { billingAddress } : {}),
      });
      if (confirmResult.type === "error") {
        setError(stripeConfirmError(confirmResult.error));
        setBusy(false);
        return;
      }
    } catch (caught) {
      event.paymentFailed({ reason: "fail" });
      setError(caught instanceof Error ? { code: "message", message: caught.message } : { code: "failed" });
      setBusy(false);
      return;
    }
    clearPaymentState();
    window.location.replace(checkoutHref(`/order-confirmation/${payOrderId}`));
  }

  return { error, busy, pay };
}
