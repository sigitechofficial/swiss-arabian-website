import type { Stripe } from "@stripe/stripe-js";

import { KeyedError } from "@/lib/i18n/keyedError";

import type { RenewalAuthenticationSession } from "../api/subscription.api";
import type { SubscriptionDetail } from "../types/subscription.types";
import { publishableKeyOf, websiteSupportsProvider } from "./cardSetup";

export type RenewalAuthenticationResult =
  /** The backend reconciled the payment; `detail` is the subscription as it is now. */
  | { kind: "completed"; detail: SubscriptionDetail; bankMessage: string | null }
  /** The market's provider has no authentication step on this website. */
  | { kind: "provider_unavailable" }
  /** D170: the shopper went to the gateway's own page; the page handles the return. */
  | { kind: "redirected" };

/**
 * Renewal bank authentication (3-D Secure) for a payment in ACTION_REQUIRED:
 *
 * 1. `start` (POST :id/payment/authentication) returns the payment's client
 *    secret and the market account's publishable key;
 * 2. Stripe.js, loaded with exactly that key, runs `handleNextAction`;
 * 3. `complete` (POST :id/payment/authentication/complete) lets the backend
 *    read the payment from the provider and returns the subscription view.
 *
 * The backend never trusts the browser's result, so `complete` runs whatever
 * the bank step answered (authenticated, failed, or closed by the shopper);
 * the bank's own words, when it refused, come back as `bankMessage`.
 */
export async function authenticateRenewalPayment(input: {
  start: () => Promise<RenewalAuthenticationSession>;
  complete: () => Promise<SubscriptionDetail>;
  /** D170: opens the gateway's own page (`REDIRECT` gateways); false when there is none. */
  goToGatewayPage?: (redirectUrl: string | null | undefined) => boolean;
  loadStripe: (publishableKey: string) => Promise<Pick<Stripe, "handleNextAction" | "confirmPayment"> | null>;
  /** Where Stripe may send the shopper back after a bank page that needs a redirect. */
  returnUrl?: string;
}): Promise<RenewalAuthenticationResult> {
  const session = await input.start();
  if (session.customerPaymentStep === "REDIRECT") {
    // The gateway runs the bank check on its own page and sends the shopper back to this page.
    if (input.goToGatewayPage?.(session.redirectUrl)) return { kind: "redirected" };
    throw new KeyedError("subs.auth.unavailable");
  }
  if (!websiteSupportsProvider(session.providerCode)) return { kind: "provider_unavailable" };
  const publishableKey = publishableKeyOf(session.publishableKey);
  const clientSecret = session.clientSecret?.trim();
  if (!publishableKey || !clientSecret) throw new KeyedError("subs.auth.unavailable");
  const stripe = await input.loadStripe(publishableKey);
  if (!stripe) throw new KeyedError("subs.auth.stripeUnavailable");
  let bankMessage: string | null = null;
  try {
    const paymentMethod = session.paymentMethodId?.trim();
    // F58: an off-session charge the bank wanted to check is confirmed again with the saved card
    // (Stripe shows the bank's step); a payment already waiting on an action has it handled.
    const result = paymentMethod
      ? await stripe.confirmPayment({
          clientSecret,
          confirmParams: {
            payment_method: paymentMethod,
            return_url: input.returnUrl ?? window.location.href,
          },
          redirect: "if_required",
        })
      : await stripe.handleNextAction({ clientSecret });
    if (result.error) bankMessage = result.error.message?.trim() || null;
  } catch {
    // Stripe throws when the payment no longer needs an action (it was settled
    // meanwhile): the backend's reading below says what happened.
  }
  const detail = await input.complete();
  return { kind: "completed", detail, bankMessage };
}
