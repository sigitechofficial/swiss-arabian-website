"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getPaymentStatus, isPaidStatus, pollUntilPaymentSettles } from "../api/orders.service";
import { checkoutHref } from "../utils/checkoutLocale";
import { ApiClientError } from "@/lib/api/apiError";
import { knownErrorMessage } from "@/lib/api/userFacingErrors";
import {
  clearPaymentState,
  getStoredOrderId,
  getStoredOrderNumber,
  getStoredPaymentMethodId,
  getStoredPaymentProviderCode,
  getStoredZonePaymentMethodId,
  incrementPayAttempt,
  storeOrderId } from "../utils/checkoutSession";
import { PaymentGatewayError, PaymentRejectedError, startPayment } from "../utils/startPayment";
import { isWaitingTransfer } from "@/features/orders/utils/bankTransfer";
import { forgetRetryNow } from "../utils/paymentRetryHref";
import { tabbyLang } from "../utils/tabby";

/** What the platform said about an order's payment after a provider return. */
export type PaymentSettlement =
  | { kind: "paid" }
  | { kind: "failed"; status: string }
  | { kind: "timeout" };

/**
 * Polls the platform once for `orderId` (null = wait). Paid → clears the
 * stored payment and replaces the page with the order confirmation. The
 * provider's return link proves nothing: only the platform status counts.
 */
export function useSettlePayment(orderId: string | null): PaymentSettlement | null {
  const router = useRouter();
  const [settlement, setSettlement] = useState<PaymentSettlement | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!orderId || started.current) return;
    started.current = true;
    void (async () => {
      const result = await pollUntilPaymentSettles(orderId);
      if (result.success) {
        clearPaymentState();
        setSettlement({ kind: "paid" });
        router.replace(checkoutHref(`/order-confirmation/${orderId}`));
        return;
      }
      setSettlement(result.status === "TIMEOUT" ? { kind: "timeout" } : { kind: "failed", status: result.status });
    })();
  }, [orderId, router]);

  return settlement;
}

/** Why a retry could not start: the gateway, the provider's own refusal, or anything else. */
export type PaymentRetryError =
  | { kind: "gateway" }
  | { kind: "rejected"; message: string }
  | { kind: "other"; message: string | null };

/**
 * The "retry payment" action for a placed-but-unpaid order (`?orderId=` or the
 * order last placed in this tab). `reason=gateway` in the address opens with
 * the gateway error. `startNow`: the shopper already pressed "Try again", so the payment opens by
 * itself, once, as soon as the order is known to be unpaid.
 */
export function usePaymentRetry({
  queryOrderId,
  storedOrderId,
  gatewayReason,
  startNow = false,
}: {
  queryOrderId: string | null;
  storedOrderId: string | null;
  gatewayReason: boolean;
  startNow?: boolean;
}) {
  const router = useRouter();
  const orderId = queryOrderId ?? storedOrderId;
  const isStoredOrder = Boolean(orderId && orderId === storedOrderId);
  const orderNumber = isStoredOrder ? getStoredOrderNumber() : null;
  const [retrying, setRetrying] = useState(false);
  // Kept from the first render: the mark is taken off the address when the payment opens.
  const [opening, setOpening] = useState(startNow);
  const opened = useRef(false);
  const [error, setError] = useState<PaymentRetryError | null>(gatewayReason ? { kind: "gateway" } : null);
  // Whether this order still has something to pay (D135): the platform's status, asked once. A
  // paid order is never offered "Retry payment" (the stored order id only says which order this
  // tab placed, not that it is unpaid): it goes to its confirmation instead.
  // `closed`: its payment was cancelled, and the order with it. The server takes no new payment for
  // it, so the page offers the bag back instead of a retry that is always refused (owner, Azure dev
  // 2026-12-23: "Retry payment" answered "This order can't be paid").
  const [payable, setPayable] = useState<"checking" | "yes" | "paid" | "closed">("checking");
  const leaveIfPaid = useCallback(
    (status: string | null | undefined) => {
      if (!isPaidStatus(status)) return false;
      setPayable("paid");
      clearPaymentState();
      router.replace(checkoutHref(`/order-confirmation/${orderId}`));
      return true;
    },
    [orderId, router],
  );
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    getPaymentStatus(orderId).then(
      (res) => {
        if (cancelled) return;
        if (leaveIfPaid(res.orderPaymentStatus)) return;
        // Its transfer may be on its way (ST-22): the order's page says how to pay, not this one.
        if (res.payments?.some(isWaitingTransfer)) {
          router.replace(checkoutHref(`/order-confirmation/${orderId}`));
          return;
        }
        setPayable(res.orderPaymentStatus?.toUpperCase() === "CANCELLED" ? "closed" : "yes");
      },
      // Status unknown (offline, guest proof missing): the retry stays possible; the backend
      // refuses to take payment twice.
      () => !cancelled && setPayable("yes"),
    );
    return () => {
      cancelled = true;
    };
  }, [orderId, leaveIfPaid, router]);

  function stopped() {
    setRetrying(false);
    setOpening(false);
  }

  async function retry() {
    if (!orderId || payable !== "yes") return;
    setRetrying(true);
    setError(null);
    try {
      // The success page recovers the order from storage after the gateway round-trip.
      storeOrderId(orderId);
      // Gateway sessions are single-use — a retry needs a fresh idempotency key.
      incrementPayAttempt();
      await startPayment(
        orderId,
        (href) => router.push(checkoutHref(href)),
        // Stored method ids belong to the last order placed in this tab; for any
        // other order let the backend use the method saved on the order.
        isStoredOrder
          ? {
              zonePaymentMethodId: getStoredZonePaymentMethodId(),
              paymentMethodId: getStoredPaymentMethodId(),
              providerCode: getStoredPaymentProviderCode(),
            }
          : {},
      );
    } catch (e) {
      if (e instanceof ApiClientError && e.code === "ORDER_NOT_PAYABLE") {
        // Paid or cancelled since the page opened: ask which, and never offer the retry again.
        const now = await getPaymentStatus(orderId).catch(() => null);
        if (!leaveIfPaid(now?.orderPaymentStatus)) setPayable("closed");
        stopped();
        return;
      }
      setError(
        e instanceof PaymentRejectedError
          ? { kind: "rejected", message: e.messages[tabbyLang(document.documentElement.lang)] }
          : e instanceof PaymentGatewayError
            ? { kind: "gateway" }
            : { kind: "other", message: knownErrorMessage(e) },
      );
      stopped();
    }
  }

  const openPayment = useEffectEvent(() => {
    opened.current = true;
    forgetRetryNow();
    void retry();
  });
  useEffect(() => {
    if (opening && payable === "yes" && !opened.current) openPayment();
  }, [opening, payable]);

  // Back from the payment page can bring this page back as it was left, still "opening".
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setRetrying(false);
      setOpening(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return {
    orderId,
    orderNumber,
    retrying,
    error,
    retry,
    /** The payment is opening by itself: show that, not the retry button. */
    opening: opening && payable !== "closed",
    /** "Retry payment" may be offered: the order is known to be unpaid (D135). */
    canRetry: payable === "yes",
    /** The order was cancelled: nothing can be paid, its bag can be taken back. */
    closed: payable === "closed",
    /** Still asking the platform whether the order is paid. */
    checking: Boolean(orderId) && payable === "checking",
  };
}

/** The order this browser placed last (null until hydrated). */
export function storedOrderIdIf(hydrated: boolean): string | null {
  return hydrated ? getStoredOrderId() : null;
}
