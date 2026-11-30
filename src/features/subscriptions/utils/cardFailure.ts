import type { MessageKey } from "@/lib/i18n/messages";

/** What the card was being used for when it failed. */
export type CardFailurePurpose = "payment" | "cardSave";

/** The error Stripe returns from `confirmPayment` / `confirmSetup` (only the fields we read). */
export type CardProviderError = {
  type?: string;
  code?: string;
  decline_code?: string;
} | null | undefined;

export type CardFailureNotice = {
  /** Our own sentence for the toast (never the provider's wording). */
  message: MessageKey;
  /**
   * Also keep it as a line by the button. False when the card form already prints the
   * reason under the card field itself (card declines), so the page never says it twice.
   */
  inline: boolean;
};

const AUTHENTICATION_CODES = new Set([
  "payment_intent_authentication_failure",
  "setup_intent_authentication_failure",
]);

const COPY: Record<CardFailurePurpose, Record<"authentication" | "declined" | "generic", MessageKey>> = {
  payment: {
    authentication: "subs.payFail.authentication",
    declined: "subs.payFail.declined",
    generic: "subs.payFail.generic",
  },
  cardSave: {
    authentication: "subs.cardFail.authentication",
    declined: "subs.cardFail.declined",
    generic: "subs.cardFail.generic",
  },
};

/**
 * How a failed card payment or card save is told to the shopper: always a toast in our
 * words (what happened, that nothing was charged, what to do next), plus a line by the
 * button unless the card form already shows the reason.
 *
 * Returns null when there is nothing to add: field errors (an incomplete number, a past
 * expiry) are marked on the card field by the form itself before anything is sent.
 */
export function cardFailureNotice(
  error: CardProviderError,
  purpose: CardFailurePurpose,
): CardFailureNotice | null {
  if (!error) return null;
  if (error.type === "validation_error") return null;
  const copy = COPY[purpose];
  if (AUTHENTICATION_CODES.has(error.code ?? "")) {
    return { message: copy.authentication, inline: true };
  }
  if (error.type === "card_error") {
    const reason = error.decline_code || error.code || "";
    if (reason === "expired_card") return { message: "subs.payFail.expiredCard", inline: false };
    if (reason === "incorrect_cvc") return { message: "subs.payFail.incorrectCvc", inline: false };
    if (reason === "insufficient_funds" && purpose === "payment") {
      return { message: "subs.payFail.insufficientFunds", inline: false };
    }
    if (reason === "processing_error") return { message: copy.generic, inline: false };
    return { message: copy.declined, inline: false };
  }
  // The provider or the connection failed (api_error, rate limits, network): nothing was taken.
  return { message: copy.generic, inline: true };
}
