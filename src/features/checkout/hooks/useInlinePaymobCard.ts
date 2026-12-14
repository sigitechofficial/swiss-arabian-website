"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { pollUntilPaymentSettles } from "../api/orders.service";
import { loadPaymobPixel, resetPaymobPixel } from "../utils/paymobPixel";
import { finishPaidCheckout } from "../utils/paymobThreeDs";
import { setInlineCardFormStatus, setWalletSubmit } from "../utils/inlineCardState";

/**
 * Paymob Pixel card form inside the checkout's payment step. Mounts the SDK
 * into `elementId` with the brand's `customStyle` (no pay button of its own:
 * the checkout's submit places the order, then fires `sa-inline-pay`, which
 * this hook turns into Pixel's `payFromOutside`). When Pixel reports the
 * payment complete, the platform is polled and a paid order opens the
 * confirmation. `failed`: the SDK could not load or start. `ready`: Pixel's card
 * form has loaded in `elementId` (until then the page shows placeholder fields).
 */
export function useInlinePaymobCard({
  orderId,
  clientSecret,
  publicKey,
  elementId,
  customStyle,
}: {
  orderId: string | null;
  clientSecret: string;
  publicKey: string | null | undefined;
  elementId: string;
  customStyle: Record<string, unknown>;
}) {
  const [failed, setFailed] = useState(false);
  // "Try again" after a failed load starts the form again (tester 2026-12-12: a disabled Pay alone
  // was a dead end).
  const [attempt, setAttempt] = useState(0);
  // Which card form has loaded: a new session (another key) is not ready until its own form is.
  const formKey = `${publicKey ?? ""}|${clientSecret}|${elementId}|${attempt}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const mounted = useRef(false);
  // SDK callbacks registered in the effect below read the latest values.
  const currentOrderId = useEffectEvent(() => orderId);
  const currentStyle = useEffectEvent(() => customStyle);

  useEffect(() => {
    if (!publicKey) return;
    let cancelled = false;
    let watcher: { disconnect: () => void } | null = null;
    mounted.current = false;
    const key = `${publicKey}|${clientSecret}|${elementId}|${attempt}`;
    const pixelScript = loadPaymobPixel();
    pixelScript.promise
      .then(() => {
        if (cancelled || !window.Pixel || mounted.current) return;
        const host = document.getElementById(elementId);
        if (!host) return;
        host.replaceChildren();
        mounted.current = true;
        // Pixel draws its card form in a frame (inside a shadow root): ready once it has loaded.
        watcher = watchPixelForm(host, () => {
          if (!cancelled) setReadyKey(key);
        });
        try {
          new window.Pixel({
            publicKey,
            clientSecret,
            paymentMethods: ["card"],
            elementId,
            disablePay: true,
            showSaveCard: false,
            forceSaveCard: false,
            beforePaymentComplete: async () => true,
            afterPaymentComplete: async () => {
              const id = currentOrderId();
              if (!id) return;
              const result = await pollUntilPaymentSettles(id);
              if (result.success) finishPaidCheckout(id);
            },
            customStyle: currentStyle(),
          });
        } catch {
          if (!cancelled) setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      watcher?.disconnect();
      pixelScript.cancel();
      document.getElementById(elementId)?.replaceChildren();
    };
  }, [clientSecret, publicKey, elementId, attempt]);

  useEffect(() => {
    function pay(event: Event) {
      const id = (event as CustomEvent<{ orderId?: string }>).detail?.orderId || orderId;
      if (!id) return;
      window.dispatchEvent(new Event("payFromOutside"));
    }
    window.addEventListener("sa-inline-pay", pay);
    return () => window.removeEventListener("sa-inline-pay", pay);
  }, [orderId]);

  const ready = readyKey === formKey;
  // Still not ready after the limit: it failed, and says so (the form sat on "Loading" for 20 s on dev).
  useEffect(() => {
    if (ready || failed) return;
    const timer = window.setTimeout(() => setFailed(true), CARD_FORM_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, [ready, failed, formKey]);
  const retry = () => {
    resetPaymobPixel();
    setFailed(false);
    setReadyKey(null);
    setAttempt((n) => n + 1);
  };
  // The page's Pay and the order placement wait for this form (tester HIGH 1, 2026-12-12).
  useEffect(() => {
    setInlineCardFormStatus(failed ? "failed" : ready ? "ready" : "loading");
  }, [failed, ready]);
  useEffect(() => () => setInlineCardFormStatus(null), []);

  return { failed, ready, retry };
}

/** Longest the card form may take to load before it counts as failed (tester 2026-12-12). */
export const CARD_FORM_LIMIT_MS = 15_000;

/** Longest the real card form stays hidden behind the placeholder, whatever the signals say. */
export const PIXEL_READY_LIMIT_MS = 8000;
/** A frame found already in place may have loaded before we listened: show it after this. */
const FRAME_SETTLE_MS = 1500;

/** The first match in `root` or in any open shadow root under it (Pixel draws in one). */
function findDeep(root: ParentNode, selector: string): Element | null {
  const direct = root.querySelector(selector);
  if (direct) return direct;
  for (const element of root.querySelectorAll("*")) {
    if (element.shadowRoot) {
      const found = findDeep(element.shadowRoot, selector);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Calls `onReady` once the card form Pixel adds to `host` has loaded. Pixel (1.2.x) draws the
 * form inside an open shadow root, which neither `host.querySelector` nor a MutationObserver on
 * `host` can see, so this looks through shadow roots and re-checks on a short timer. Ready on the
 * frame's `load`, shortly after the frame appears (its load may have passed already), at once
 * when the form is drawn without a frame, and in any case after PIXEL_READY_LIMIT_MS: the real
 * form must never stay hidden behind the placeholder. Returns a handle to stop watching.
 */
export function watchPixelForm(host: HTMLElement, onReady: () => void): { disconnect: () => void } {
  let done = false;
  let frameSeen = false;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const finish = () => {
    if (done) return;
    done = true;
    stop();
    onReady();
  };
  const check = () => {
    if (done) return;
    const frame = findDeep(host, "iframe");
    if (frame) {
      if (!frameSeen) {
        frameSeen = true;
        frame.addEventListener("load", finish, { once: true });
        timers.push(setTimeout(finish, FRAME_SETTLE_MS));
      }
      return;
    }
    if (findDeep(host, "input, form")) finish();
  };
  const observer = new MutationObserver(check);
  observer.observe(host, { childList: true, subtree: true });
  const poll = setInterval(check, 200);
  timers.push(setTimeout(finish, PIXEL_READY_LIMIT_MS));
  function stop() {
    observer.disconnect();
    clearInterval(poll);
    timers.forEach(clearTimeout);
  }
  check();
  return {
    disconnect: () => {
      done = true;
      stop();
    },
  };
}

/** Places the order from inside a payment form (the checkout page's form). */
export function submitCheckoutForm() {
  const form = document.getElementById("checkout-form");
  if (form instanceof HTMLFormElement) form.requestSubmit();
}

/**
 * Sent by the checkout when a submit has finished, whether or not it placed an order: also when
 * the form stopped it for a missing or wrong field, so a waiting wallet answers at once.
 */
export const CHECKOUT_SUBMIT_ENDED_EVENT = "sa-checkout-submit-ended";

export function announceCheckoutSubmitEnded() {
  window.dispatchEvent(new CustomEvent(CHECKOUT_SUBMIT_ENDED_EVENT));
}

/** How long a wallet waits for the order; Apple Pay gives up on its own after about 30 s. */
export const PLACE_ORDER_FOR_PAYMENT_LIMIT_MS = 25_000;

/**
 * Places the order from a payment that is already confirmed by the shopper (Apple Pay / Google Pay
 * (Stripe)) and resolves with the order id to pay, or null when no order was placed (a missing
 * field, a stock or price change, an error: the checkout shows why). The checkout says "pay now"
 * with `sa-inline-pay` once the order is placed and its payment opened, and "submit ended" in any
 * case; a submit that ended without `sa-inline-pay` placed nothing to pay.
 */
export function placeOrderForPayment(limitMs = PLACE_ORDER_FOR_PAYMENT_LIMIT_MS): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (orderId: string | null) => {
      if (settled) return;
      settled = true;
      setWalletSubmit(false);
      window.removeEventListener("sa-inline-pay", onPay);
      window.removeEventListener(CHECKOUT_SUBMIT_ENDED_EVENT, onEnded);
      window.clearTimeout(timer);
      resolve(orderId);
    };
    const onPay = (event: Event) => {
      const orderId = (event as CustomEvent<{ orderId?: string }>).detail?.orderId;
      finish(typeof orderId === "string" && orderId ? orderId : null);
    };
    // "Pay now" is sent a tick after the order is placed: let it arrive before deciding.
    const onEnded = () => window.setTimeout(() => finish(null), 0);
    const timer = window.setTimeout(() => finish(null), limitMs);
    window.addEventListener("sa-inline-pay", onPay);
    window.addEventListener(CHECKOUT_SUBMIT_ENDED_EVENT, onEnded);
    // The shopper confirmed in their wallet: the card form's checks do not apply to this submit.
    setWalletSubmit(true);
    submitCheckoutForm();
  });
}
