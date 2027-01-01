"use client";

import { paidAfterAll } from "../api/orders.service";
import { paymentStartedFor } from "../utils/paymentStarted";
import { lockBag, unlockBag } from "@/features/cart/utils/bagLock";
import { usePayState } from "./usePayState";
import {
  INLINE_CARD_INCOMPLETE_EVENT,
  setInlineCardComplete,
  setInlineCardFormStatus,
  setStripeServerUpdate,
} from "../utils/inlineCardState";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { autoRetryDelay, CARD_FORM_LIMIT_MS, reportCardFormEvent } from "../utils/cardFormIssue";
import type { StripeFormRounds } from "./useStripeFormRounds";
import { useCheckoutElements } from "@stripe/react-stripe-js/checkout";
import { englishTranslator, type MessageKey, type Translator } from "@/lib/i18n/messages";
import { toE164Phone } from "@/features/auth/api/auth.service";
import { joinFullName } from "@/lib/format/personName";
import { clearPaymentState } from "../utils/checkoutSession";
import { checkoutHref } from "../utils/checkoutLocale";

/**
 * Why a Stripe card payment did not go through. Each brand words the codes;
 * `message` carries the provider's own sentence when there is no code for it.
 */
export type StripePayError =
  | {
      code:
        | "insufficient_funds"
        | "card_declined"
        | "expired_card"
        | "incorrect_cvc"
        | "invalid_number"
        | "processing_error"
        | "failed"
        | "session_has_email"
        | "needs_email"
        | "needs_phone"
        | "needs_name"
        /** The card form is not filled in (checked before any order is placed). */
        | "card_incomplete";
    }
  | { code: "message"; message: string };

function stripeDeclineError(code?: string, declineCode?: string): StripePayError {
  if (declineCode === "insufficient_funds") return { code: "insufficient_funds" };
  if (code === "card_declined" || declineCode === "generic_decline") return { code: "card_declined" };
  if (code === "expired_card") return { code: "expired_card" };
  if (code === "incorrect_cvc") return { code: "incorrect_cvc" };
  if (code === "incorrect_number" || code === "invalid_number") return { code: "invalid_number" };
  if (code === "processing_error") return { code: "processing_error" };
  return { code: "failed" };
}

/** A Stripe Checkout confirm / load error as a code. */
export function stripeConfirmError(error: {
  message: string;
  code?: string | null;
  paymentFailed?: { declineCode: string | null };
}): StripePayError {
  if (error.code === "paymentFailed") {
    return stripeDeclineError("card_declined", error.paymentFailed?.declineCode ?? undefined);
  }
  const message = error.message || "";
  if (/customer_email|already set on the Checkout Session/i.test(message)) return { code: "session_has_email" };
  if (/email/i.test(message)) return { code: "needs_email" };
  if (/phone_number_collection|phone number/i.test(message)) return { code: "needs_phone" };
  return message ? { code: "message", message } : { code: "failed" };
}

const STRIPE_PAY_ERROR: Record<Exclude<StripePayError["code"], "message">, MessageKey> = {
  insufficient_funds: "checkout.stripe.error.insufficientFunds",
  card_declined: "checkout.stripe.error.declined",
  expired_card: "checkout.stripe.error.expired",
  incorrect_cvc: "checkout.stripe.error.cvc",
  invalid_number: "checkout.stripe.error.number",
  processing_error: "checkout.stripe.error.processing",
  session_has_email: "checkout.stripe.error.sessionEmail",
  needs_email: "checkout.stripe.error.needsEmail",
  needs_phone: "checkout.stripe.error.needsPhone",
  needs_name: "checkout.stripe.error.needsName",
  card_incomplete: "checkout.stripe.error.cardIncomplete",
  failed: "checkout.stripe.error.failed",
};

/** Swiss Arabian's sentences (also the default for any brand without its own), in the page's language. */
export function stripePayErrorText(error: StripePayError, t: Translator = englishTranslator): string {
  if (error.code === "message") return error.message;
  return t(STRIPE_PAY_ERROR[error.code] ?? "checkout.stripe.error.failed");
}

function readCheckoutControl(name: string): string {
  const form = document.getElementById("checkout-form");
  if (!(form instanceof HTMLFormElement)) return "";
  const field = form.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
  return field?.value?.trim() || "";
}

/**
 * The email to hand `confirm()`: only when the session has none. A session
 * created with the customer's email rejects a second one.
 */
export function confirmEmail(checkout: { email?: string | null }, email: string): { email?: string } {
  if (!email.includes("@")) return {};
  return checkout.email ? {} : { email };
}

export async function ignoreIfAlreadyOnSession(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/already set|cannot update the (email|phone)/i.test(message)) throw error;
  }
}

function toStripePhone(value?: string | null): string {
  const trimmed = value?.trim() || "";
  if (!trimmed.startsWith("+")) return "";
  const e164 = toE164Phone(trimmed);
  return e164.startsWith("+") && e164.replace(/\D/g, "").length >= 8 ? e164 : "";
}

export type StripeContact = { email?: string | null; name?: string | null; phone?: string | null; country?: string | null };

/** Contact and billing address for Stripe: the order's, else the checkout form's fields. */
export function resolveStripeContact(explicit: StripeContact) {
  const email = explicit.email?.trim() || readCheckoutControl("email");
  const name = explicit.name?.trim() || joinFullName(readCheckoutControl("delFirstName"), readCheckoutControl("delLastName")) || readCheckoutControl("delName");
  const phone = toStripePhone(explicit.phone);
  // The order's country; unknown → no billing address (Stripe needs a country in one, and asks).
  const country = explicit.country?.trim().toUpperCase() || "";
  const line1 = readCheckoutControl("delAddr1");
  const city = readCheckoutControl("delCity");
  const billingAddress = country
    ? {
        name: name || undefined,
        address: {
          country,
          ...(line1 ? { line1 } : {}),
          ...(readCheckoutControl("delAddr2") ? { line2: readCheckoutControl("delAddr2") } : {}),
          ...(city ? { city } : {}),
          ...(readCheckoutControl("delEmirate") ? { state: readCheckoutControl("delEmirate") } : {}),
          // Stripe needs a postcode here (the card form hides the field); markets
          // without postcodes send its stand-in. It stays with Stripe, never on the order.
          postal_code: readCheckoutControl("delPostal") || "00000",
        },
      }
    : undefined;
  return { email, name, phone, billingAddress };
}

/**
 * Stripe Payment Element card payment (inside `CheckoutElementsProvider`):
 * checks the contact, confirms with Stripe, then opens the order confirmation
 * in the shopper's language. Also pays on the checkout page's `sa-inline-pay`
 * event (the order id in its detail). The view renders the Payment Element and
 * reports `onReady` / `onLoadError`.
 */
export function useStripeCardPayment({
  orderId,
  onNeedOrder,
  rounds,
  ...contactProps
}: StripeContact & {
  orderId: string;
  onNeedOrder?: () => void;
  /** Try again and automatic retries (useStripeFormRounds); without it the form cannot start itself again. */
  rounds?: StripeFormRounds;
}) {
  const checkoutState = useCheckoutElements();
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [phase, setPhase] = useState<"idle" | "confirming" | "polling">("idle");
  const [error, setError] = useState<StripePayError | null>(null);
  // Card details complete (Payment Element `onChange`): checked before any order is placed.
  const [cardComplete, setCardComplete] = useState(false);

  useEffect(() => {
    setInlineCardComplete(cardComplete);
  }, [cardComplete]);
  useEffect(() => () => setInlineCardComplete(null), []);
  // Never "Loading…" for good (owner, Azure dev 2026-12-18): past the limit the shopper is told,
  // with Try again; Stripe's form that still comes clears it. A load error is retried by itself first.
  const [overLimit, setOverLimit] = useState(false);
  const startedAt = useRef(0);
  // When Stripe.js had loaded the checkout, ms after the form started (for the `loaded` report).
  const scriptAt = useRef<number | null>(null);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  useEffect(() => {
    if (checkoutState.type !== "loading" && scriptAt.current == null) {
      scriptAt.current = Date.now() - startedAt.current;
    }
  }, [checkoutState.type]);
  const onLimit = useEffectEvent(() => {
    setOverLimit(true);
    reportCardFormEvent({
      provider: "stripe",
      stage: checkoutState.type === "loading" ? "script" : "frame",
      reason: "frame_timeout",
      outcome: "failed",
      attempt: rounds?.autoRetriesUsed ?? 0,
      elapsedMs: Date.now() - startedAt.current,
    });
  });
  useEffect(() => {
    if (ready || loadFailed) return;
    const timer = window.setTimeout(onLimit, CARD_FORM_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, [ready, loadFailed]);
  const retryDelay = loadFailed && !ready && rounds ? autoRetryDelay(rounds.autoRetriesUsed) : null;
  const onLoadFailed = useEffectEvent(() => {
    reportCardFormEvent({
      provider: "stripe",
      stage: "mount",
      reason: "mount_failed",
      outcome: retryDelay == null ? "failed" : "retrying",
      attempt: rounds?.autoRetriesUsed ?? 0,
      elapsedMs: Date.now() - startedAt.current,
    });
  });
  useEffect(() => {
    if (!loadFailed || ready) return;
    onLoadFailed();
    if (retryDelay == null || !rounds) return;
    const timer = window.setTimeout(rounds.autoRetry, retryDelay);
    return () => window.clearTimeout(timer);
  }, [loadFailed, ready, retryDelay, rounds]);
  const onRecovered = useEffectEvent(() => {
    if (!overLimit && !(rounds && rounds.autoRetriesUsed > 0)) return;
    reportCardFormEvent({
      provider: "stripe",
      stage: "frame",
      reason: overLimit ? "frame_timeout" : "mount_failed",
      outcome: "recovered",
      attempt: rounds?.autoRetriesUsed ?? 0,
      elapsedMs: Date.now() - startedAt.current,
    });
  });
  // Every form that shows: once, with how long each step took (UAE-G1181).
  const onLoaded = useEffectEvent(() => {
    const elapsed = Date.now() - startedAt.current;
    reportCardFormEvent({
      provider: "stripe",
      stage: "frame",
      reason: "ok",
      outcome: "loaded",
      attempt: rounds?.autoRetriesUsed ?? 0,
      elapsedMs: elapsed,
      ...(scriptAt.current != null ? { scriptMs: scriptAt.current } : {}),
      frameMs: elapsed,
    });
  });
  useEffect(() => {
    if (!ready) return;
    onLoaded();
    onRecovered();
  }, [ready]);
  const shownLoadFailed = !ready && ((loadFailed && retryDelay == null) || overLimit);
  // The page's Pay and the order placement wait for this form (tester HIGH 1, 2026-12-12).
  const formFailed = shownLoadFailed || checkoutState.type === "error";
  useEffect(() => {
    setInlineCardFormStatus(formFailed ? "failed" : ready ? "ready" : "loading");
  }, [formFailed, ready]);
  useEffect(() => () => setInlineCardFormStatus(null), []);
  const { updating } = usePayState();
  // A new checkout total reaches this form through Stripe's runServerUpdate: the form stays.
  useEffect(() => {
    if (checkoutState.type !== "success") return;
    const { checkout } = checkoutState;
    setStripeServerUpdate(async (run) => (await checkout.runServerUpdate(run)).type === "success");
    return () => setStripeServerUpdate(null);
  }, [checkoutState]);
  useEffect(() => {
    const onIncomplete = () => setError({ code: "card_incomplete" });
    window.addEventListener(INLINE_CARD_INCOMPLETE_EVENT, onIncomplete);
    return () => window.removeEventListener(INLINE_CARD_INCOMPLETE_EVENT, onIncomplete);
  }, []);

  /** Pays, with the bag locked until Stripe answers. A paid order leaves this page still locked. */
  async function confirm(payingOrderId = orderId) {
    // Already paying: that payment holds the lock and lets it go.
    if (phase !== "idle") return;
    lockBag("card");
    let paid = false;
    try {
      paid = await confirmPayment(payingOrderId);
    } finally {
      if (!paid) unlockBag("card");
    }
  }

  async function confirmPayment(payingOrderId: string): Promise<boolean> {
    if (checkoutState.type !== "success") return false;
    // Empty or unfinished card details: say so at the form, and place no order.
    if (!cardComplete) {
      setError({ code: "card_incomplete" });
      return false;
    }
    if (!payingOrderId) {
      onNeedOrder?.();
      return false;
    }
    const { checkout } = checkoutState;
    const contact = resolveStripeContact(contactProps);
    if (!contact.email.includes("@")) {
      setError({ code: "needs_email" });
      return false;
    }
    if (!contact.phone) {
      setError({ code: "needs_phone" });
      return false;
    }
    if (!contact.name) {
      setError({ code: "needs_name" });
      return false;
    }
    // No card without a payment of ours for this order (641): checkout starts it, then asks again.
    if (!paymentStartedFor(payingOrderId)) {
      setError({ code: "failed" });
      return false;
    }
    setPhase("confirming");
    setError(null);

    try {
      await ignoreIfAlreadyOnSession(() => checkout.updatePhoneNumber(contact.phone));
      const billingAddress = contact.billingAddress;
      if (billingAddress) {
        await ignoreIfAlreadyOnSession(() => checkout.updateBillingAddress(billingAddress));
      }
      const confirmResult = await checkout.confirm({
        redirect: "if_required",
        ...confirmEmail(checkout, contact.email),
        phoneNumber: contact.phone,
        ...(billingAddress ? { billingAddress } : {}),
      });
      if (confirmResult.type === "error") {
        // Stripe answered: asked once, so a declined card is said at once.
        return await failedUnlessPaid(payingOrderId, stripeConfirmError(confirmResult.error), [0]);
      }
    } catch (caught) {
      return await failedUnlessPaid(
        payingOrderId,
        caught instanceof Error ? { code: "message", message: caught.message } : { code: "failed" },
      );
    }

    return finish(payingOrderId);
  }

  /**
   * An error is only one when the order is not paid (643): the line can fail after the card was charged, and pressing again
   * then says "already complete". The platform is asked before the shopper reads that it failed.
   */
  async function failedUnlessPaid(
    payingOrderId: string,
    problem: StripePayError,
    waits?: readonly number[],
  ): Promise<boolean> {
    if (await paidAfterAll(payingOrderId, waits)) return finish(payingOrderId);
    setError(problem);
    setPhase("idle");
    return false;
  }

  function finish(payingOrderId: string): boolean {
    setPhase("polling");
    clearPaymentState();
    window.location.replace(checkoutHref(`/order-confirmation/${payingOrderId}`));
    return true;
  }

  useEffect(() => {
    function onPay(event: Event) {
      const id = (event as CustomEvent<{ orderId?: string }>).detail?.orderId;
      void confirm(id || orderId);
    }
    window.addEventListener("sa-inline-pay", onPay);
    return () => window.removeEventListener("sa-inline-pay", onPay);
  });

  return {
    checkoutState,
    /** the session could not be loaded (expired, provider error) */
    sessionError: checkoutState.type === "error" ? stripeConfirmError(checkoutState.error) : null,
    ready,
    /** The form did not load (after the automatic retries), or not within CARD_FORM_LIMIT_MS. */
    loadFailed: shownLoadFailed,
    /** Try again (null when the form cannot start itself again). */
    retry: rounds?.retry ?? null,
    onReady: () => setReady(true),
    onLoadError: () => setLoadFailed(true),
    /** Pass to the Payment Element: whether the card details are complete. */
    onChange: (event: { complete: boolean }) => {
      setCardComplete(event.complete);
      if (event.complete) setError((current) => (current?.code === "card_incomplete" ? null : current));
    },
    phase,
    /** The total is being worked out after a bag change: Pay says so and waits. */
    updating: updating && phase === "idle",
    error,
    // Never the old total while the bag change is being priced (tester 2026-12-12).
    canPay: checkoutState.type === "success" && phase === "idle" && !updating,
    confirm,
  };
}
