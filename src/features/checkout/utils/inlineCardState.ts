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

/**
 * Set while a submit is placing the order for a payment the shopper already confirmed in their
 * wallet (Apple Pay / Google Pay (Stripe)). Such a payment carries its own card, so the card form's
 * checks below do not apply to it (Azure dev 2026-12-14: an empty card form stopped the Apple Pay
 * order, and the sheet showed "Payment Not Completed").
 */
let walletSubmit = false;

export function setWalletSubmit(value: boolean): void {
  walletSubmit = value;
}

export function isWalletSubmit(): boolean {
  return walletSubmit;
}

/**
 * Why the card form on this page keeps an order from being placed, or null when it does not:
 * - `failed` / `loading`: the card form failed or has not loaded (no order without a way to pay);
 * - `incomplete`: the card details are not filled in.
 * A wallet-confirmed payment (Apple Pay / Google Pay (Stripe)) and a fully covered order skip both.
 */
export function cardFormBlocksOrder(input: {
  usesCardForm: boolean;
  covered: boolean;
  walletConfirmed: boolean;
  status: InlineCardFormStatus | null;
  incomplete: boolean;
}): "failed" | "loading" | "incomplete" | null {
  if (!input.usesCardForm || input.walletConfirmed) return null;
  if (!input.covered && input.status !== "ready") return input.status === "failed" ? "failed" : "loading";
  if (input.incomplete) return "incomplete";
  return null;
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

/**
 * The on-page card form's state, and whether the checkout is pricing a bag change (tester HIGH 1,
 * 2026-12-12: Pay was enabled while Paymob's card form was loading or had failed, and pressing it
 * placed an unpaid order with no card form). The Paymob and Stripe forms report their state; the
 * page's Pay (`canSubmit`), the order placement and Stripe's own Pay read it.
 *
 * `cardForm` is null while no card form is shown (another method, or none yet).
 */
export type InlineCardFormStatus = "loading" | "ready" | "failed";

type PayState = { cardForm: InlineCardFormStatus | null; updating: boolean };

let payState: PayState = { cardForm: null, updating: false };
const listeners = new Set<() => void>();

function setPayState(next: Partial<PayState>): void {
  const merged = { ...payState, ...next };
  if (merged.cardForm === payState.cardForm && merged.updating === payState.updating) return;
  payState = merged;
  for (const listener of listeners) listener();
}

export function setInlineCardFormStatus(status: InlineCardFormStatus | null): void {
  setPayState({ cardForm: status });
}

export function inlineCardFormStatus(): InlineCardFormStatus | null {
  return payState.cardForm;
}

export function setCheckoutUpdating(updating: boolean): void {
  setPayState({ updating });
}

export function subscribePayState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function payStateSnapshot(): PayState {
  return payState;
}

const SERVER_PAY_STATE: PayState = { cardForm: null, updating: false };
export function serverPayStateSnapshot(): PayState {
  return SERVER_PAY_STATE;
}
