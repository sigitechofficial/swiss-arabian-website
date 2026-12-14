"use client";

import { useEffect, useState } from "react";
import type {
  StripeCheckoutExpressCheckoutElementOptions,
  StripeExpressCheckoutElementReadyEvent,
} from "@stripe/stripe-js";

export type WalletKind = "apple_pay" | "google_pay";

/** How long Stripe gets to say whether the wallet can run here; no answer counts as no. */
export const WALLET_READY_LIMIT_MS = 6000;

/**
 * Stripe's Express Checkout Element options (Checkout Sessions, `@stripe/react-stripe-js/checkout`)
 * for one wallet button (Apple Pay or Google Pay), the same for both brands; only the button
 * height is the brand's.
 *
 * No `layout.overflow: "never"`: with it the element never finishes loading and never sends
 * `ready`, so the wallet was reported unavailable on every device (Azure dev, 2026-12-14: an
 * iPhone with Apple Pay set up showed "Apple Pay isn't available"; the same Checkout Session
 * answered "available" in 1.4 s without it). One button is shown by allowing only that wallet.
 */
export function walletButtonOptions(
  wallet: WalletKind,
  buttonHeight: number,
): StripeCheckoutExpressCheckoutElementOptions {
  const apple = wallet === "apple_pay";
  return {
    buttonHeight,
    buttonType: { applePay: "plain", googlePay: "plain" },
    buttonTheme: { applePay: "black", googlePay: "white" },
    layout: { maxColumns: 1, maxRows: 1 },
    paymentMethodOrder: [wallet],
    paymentMethods: {
      applePay: apple ? "always" : "never",
      googlePay: apple ? "never" : "always",
      link: "never",
      paypal: "never",
      amazonPay: "never",
    },
  };
}

/**
 * Whether Stripe can show the wallet here: null while unknown, then Stripe's own answer
 * (`ready` with `availablePaymentMethods`). Stripe draws nothing when the wallet can't run (no
 * Apple Pay in this browser, no card in Google Pay, address not registered with Stripe); with no
 * answer within the limit the wallet counts as unavailable (Azure dev QA-3: the shopper was
 * stuck), and a later answer still wins.
 */
export function useWalletButton(wallet: WalletKind, buttonHeight: number) {
  const [walletReady, setWalletReady] = useState<boolean | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setWalletReady((ready) => (ready === null ? false : ready));
    }, WALLET_READY_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const apple = wallet === "apple_pay";
  return {
    walletReady,
    options: walletButtonOptions(wallet, buttonHeight),
    onReady: (event: Pick<StripeExpressCheckoutElementReadyEvent, "availablePaymentMethods">) => {
      const available = event.availablePaymentMethods;
      setWalletReady(Boolean(apple ? available?.applePay : available?.googlePay));
    },
  };
}
