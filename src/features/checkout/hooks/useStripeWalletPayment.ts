"use client";

import { paidAfterAll } from "../api/orders.service";
import { paymentStartedFor } from "../utils/paymentStarted";
import { useState } from "react";
import { useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import type { StripeExpressCheckoutElementConfirmEvent } from "@stripe/stripe-js";
import { lockBag, unlockBag } from "@/features/cart/utils/bagLock";
import { useWalletOrderPlacement, type PlaceWalletOrder } from "../context/WalletOrderPlacement";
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
 * With no order yet (the wallet confirmed before the order was placed), the checkout page places
 * it (`WalletOrderPlacementProvider`) and the same wallet event pays it: the shopper's confirmation
 * is never dropped. When no order could be placed in time, the wallet sheet is told the payment
 * failed (it never just times out with "Payment Not Completed", Azure dev 2026-12-14) and the
 * checkout shows why.
 */
export function useStripeWalletPayment({
  orderId,
  ...contactProps
}: StripeContact & {
  orderId: string | null | undefined;
}) {
  const placeOrder = useWalletOrderPlacement();
  const checkoutState = useCheckoutElements();
  const [error, setError] = useState<StripePayError | null>(null);
  const [busy, setBusy] = useState(false);

  async function pay(event: StripeExpressCheckoutElementConfirmEvent) {
    if (checkoutState.type !== "success" || busy) {
      event.paymentFailed({ reason: "fail" });
      return;
    }
    // The bag is locked until the wallet's payment ends. A paid order leaves this page still locked.
    lockBag("wallet");
    let paid = false;
    try {
      paid = await payWith(checkoutState.checkout, event);
    } finally {
      if (!paid) unlockBag("wallet");
    }
  }

  async function payWith(
    checkout: Extract<typeof checkoutState, { type: "success" }>["checkout"],
    event: StripeExpressCheckoutElementConfirmEvent,
  ): Promise<boolean> {
    const contact = resolveStripeContact(contactProps);
    setBusy(true);
    setError(null);
    const payOrderId = orderId || (placeOrder ? await placeOrderInTime(placeOrder) : null);
    // Also without a payment of ours for the order (641): the wallet's money would have no order.
    if (!payOrderId || !paymentStartedFor(payOrderId)) {
      event.paymentFailed({ reason: "fail" });
      setBusy(false);
      return false;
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
      if (confirmResult.type === "error" && !(await paidAfterAll(payOrderId, [0]))) {
        setError(stripeConfirmError(confirmResult.error));
        setBusy(false);
        return false;
      }
    } catch (caught) {
      // The line can fail after the wallet was charged (643): then the order is paid, and its page opens.
      if (await paidAfterAll(payOrderId)) {
        clearPaymentState();
        window.location.replace(checkoutHref(`/order-confirmation/${payOrderId}`));
        return true;
      }
      event.paymentFailed({ reason: "fail" });
      setError(caught instanceof Error ? { code: "message", message: caught.message } : { code: "failed" });
      setBusy(false);
      return false;
    }
    clearPaymentState();
    window.location.replace(checkoutHref(`/order-confirmation/${payOrderId}`));
    return true;
  }

  return { error, busy, pay };
}

/** How long a wallet waits for the order; Apple Pay gives up on its own after about 30 s. */
export const WALLET_ORDER_LIMIT_MS = 25_000;

/** The placed order, or null when none was placed (or not within the wallet's time). */
export function placeOrderInTime(
  placeOrder: PlaceWalletOrder,
  limitMs = WALLET_ORDER_LIMIT_MS,
): Promise<string | null> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), limitMs);
    placeOrder().then(
      (orderId) => {
        window.clearTimeout(timer);
        resolve(orderId || null);
      },
      () => {
        window.clearTimeout(timer);
        resolve(null);
      },
    );
  });
}
