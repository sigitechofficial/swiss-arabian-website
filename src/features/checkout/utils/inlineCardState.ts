/**
 * Whether the on-page Stripe card form holds complete card details (tester 2026-12-12: Pay with
 * empty card fields placed an unpaid order, then failed with "try another card or contact your
 * bank"). The card form reports it (Payment Element `onChange` → `complete`); checkout asks before
 * it places an order for a card payment, so an incomplete card never creates an order.
 *
 * Null while no Stripe card form is shown (another method, Paymob's own frame): nothing to check.
 */
let complete: boolean | null = null;

/** Event the card form listens to: show "enter your card details" at the form. */
export const INLINE_CARD_INCOMPLETE_EVENT = "sa-inline-card-incomplete";

export function setInlineCardComplete(value: boolean | null): void {
  complete = value;
}

/** True only when a Stripe card form is shown and its details are not complete. */
export function inlineCardIncomplete(): boolean {
  return complete === false;
}

/** Ask the card form to say its details are missing (and keep the order unplaced). */
export function flagInlineCardIncomplete(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(INLINE_CARD_INCOMPLETE_EVENT));
}

/**
 * Stripe's `runServerUpdate` of the card form on the page, while one is shown: a server call that
 * changes the open session (its total) runs inside it, so Stripe.js reads the session again and the
 * card the shopper typed stays. Resolves true when Stripe took the update.
 */
export type StripeServerUpdate = (run: () => Promise<unknown>) => Promise<boolean>;

let serverUpdate: StripeServerUpdate | null = null;

export function setStripeServerUpdate(value: StripeServerUpdate | null): void {
  serverUpdate = value;
}

export function stripeServerUpdate(): StripeServerUpdate | null {
  return serverUpdate;
}
