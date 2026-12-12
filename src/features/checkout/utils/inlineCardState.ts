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
