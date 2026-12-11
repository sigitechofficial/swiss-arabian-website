"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Which wallets this device can pay with. Checkout lists Apple Pay or Google Pay only when the
 * answer is yes, and never while it is unknown (QA-57, the owner: "if device isn't supporting apple
 * pay or google pay why they show up?"; picking one showed "Loading secure card form…" forever).
 */
export type WalletAvailability = { apple: boolean; google: boolean };

const GOOGLE_PAY_SCRIPT = "https://pay.google.com/gp/p/js/pay.js";
/** Google's answer is awaited this long; no answer is a no. */
export const GOOGLE_PAY_CHECK_LIMIT_MS = 4000;

type GooglePaymentsClient = {
  isReadyToPay(request: unknown): Promise<{ result?: boolean; paymentMethodPresent?: boolean }>;
};
type GooglePayApi = { payments?: { api?: { PaymentsClient: new (options: { environment: string }) => GooglePaymentsClient } } };

/** Apple Pay: Safari's own answer (an Apple device with Apple Pay set up); false elsewhere. */
export function applePayAvailable(): boolean {
  try {
    const session = (window as unknown as { ApplePaySession?: { canMakePayments?: () => boolean } }).ApplePaySession;
    return Boolean(session?.canMakePayments?.());
  } catch {
    return false;
  }
}

let googleScript: Promise<GooglePayApi | null> | null = null;
function loadGooglePay(): Promise<GooglePayApi | null> {
  googleScript ??= new Promise((resolve) => {
    const existing = (window as unknown as { google?: GooglePayApi }).google;
    if (existing?.payments?.api) return resolve(existing);
    const script = document.createElement("script");
    script.src = GOOGLE_PAY_SCRIPT;
    script.async = true;
    script.onload = () => resolve((window as unknown as { google?: GooglePayApi }).google ?? null);
    script.onerror = () => resolve(null);
    document.head.append(script);
  });
  return googleScript;
}

let googleAnswer: Promise<boolean> | null = null;
/**
 * Google Pay: Google's own readiness check (the one Stripe's button relies on), for a card the
 * shopper already has in Google Pay. Asked once per page; no answer in time counts as no.
 */
export function googlePayAvailable(limitMs = GOOGLE_PAY_CHECK_LIMIT_MS): Promise<boolean> {
  googleAnswer ??= (async () => {
    const google = await loadGooglePay();
    const Client = google?.payments?.api?.PaymentsClient;
    if (!Client) return false;
    // Always Google's PRODUCTION answer: it is only a question (no payment is made), and in TEST
    // Google reports a card present when there is none, so Google Pay was listed in a browser
    // without one and then said "not available" (Azure QA-57). Stripe's button, in test mode too,
    // needs a real card in the shopper's Google account.
    const client = new Client({ environment: "PRODUCTION" });
    const answer = await client.isReadyToPay({
      apiVersion: 2,
      apiVersionMinor: 0,
      allowedPaymentMethods: [
        {
          type: "CARD",
          parameters: {
            allowedAuthMethods: ["PAN_ONLY", "CRYPTOGRAM_3DS"],
            allowedCardNetworks: ["VISA", "MASTERCARD", "AMEX"],
          },
        },
      ],
      existingPaymentMethodRequired: true,
    });
    return Boolean(answer.result && answer.paymentMethodPresent !== false);
  })().catch(() => false);
  const timeout = new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), limitMs));
  return Promise.race([googleAnswer, timeout]);
}

const noSubscribe = () => () => undefined;

/** Wallet availability for checkout's payment list (both brands). Nothing is shown while unknown. */
export function useWalletAvailability(enabled: boolean): WalletAvailability {
  const apple = useSyncExternalStore(noSubscribe, applePayAvailable, () => false);
  const [google, setGoogle] = useState(false);
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    void googlePayAvailable().then((ready) => {
      if (live) setGoogle(ready);
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return { apple: enabled && apple, google: enabled && google };
}

/** For tests: forget the cached answers. */
export function resetWalletAvailabilityForTests(): void {
  googleScript = null;
  googleAnswer = null;
}
