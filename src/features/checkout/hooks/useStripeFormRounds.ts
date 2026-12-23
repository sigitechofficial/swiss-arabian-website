"use client";

import { useCallback, useState } from "react";
import { forgetStripe } from "@/lib/stripe/getStripe";

/** What the Stripe card form needs to start itself again (Try again, or an automatic retry). */
export type StripeFormRounds = {
  /** Automatic retries used since the form first loaded or the shopper's last Try again. */
  autoRetriesUsed: number;
  /** The shopper's Try again: a fresh Stripe.js and form, and a fresh retry budget. */
  retry: () => void;
  /** An automatic retry (counted against the budget, CARD_FORM_AUTO_RETRY_MS). */
  autoRetry: () => void;
};

/**
 * Remount key and retry handles for the Stripe card form of both brands. The provider is keyed by
 * `key`, so a new round mounts a new `CheckoutElementsProvider` with a freshly loaded Stripe.js:
 * before, a Stripe.js that did not load left the form on its placeholder for the page's life.
 */
export function useStripeFormRounds(publishableKey: string | null | undefined): StripeFormRounds & { key: string } {
  const [round, setRound] = useState({ manual: 0, auto: 0 });
  const restart = useCallback(
    (kind: "manual" | "auto") => {
      if (publishableKey) forgetStripe(publishableKey);
      setRound((current) =>
        kind === "manual" ? { manual: current.manual + 1, auto: 0 } : { ...current, auto: current.auto + 1 },
      );
    },
    [publishableKey],
  );
  return {
    key: `${round.manual}|${round.auto}`,
    autoRetriesUsed: round.auto,
    retry: useCallback(() => restart("manual"), [restart]),
    autoRetry: useCallback(() => restart("auto"), [restart]),
  };
}
