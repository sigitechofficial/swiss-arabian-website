import { describe, expect, it } from "vitest";
import { cardFormBlocksOrder } from "./inlineCardState";

/**
 * Azure dev 2026-12-14, owner's iPhone: Apple Pay (Stripe) confirmed, but the checkout's card-form
 * checks (no card form shown, card details empty) stopped the order, so nothing was paid and Apple
 * showed "Payment Not Completed". A wallet-confirmed payment brings its own card.
 */
describe("cardFormBlocksOrder", () => {
  const base = { usesCardForm: true, covered: false, walletConfirmed: false, status: "ready" as const, incomplete: false };

  it("keeps the card checks for a card paid in the form on this page", () => {
    expect(cardFormBlocksOrder({ ...base, incomplete: true })).toBe("incomplete");
    expect(cardFormBlocksOrder({ ...base, status: "failed" })).toBe("failed");
    expect(cardFormBlocksOrder({ ...base, status: null })).toBe("loading");
    expect(cardFormBlocksOrder(base)).toBeNull();
  });

  it("skips them for Apple Pay / Google Pay (Stripe): no card form, empty card details", () => {
    expect(cardFormBlocksOrder({ ...base, walletConfirmed: true, incomplete: true })).toBeNull();
    expect(cardFormBlocksOrder({ ...base, walletConfirmed: true, status: null, incomplete: true })).toBeNull();
  });

  it("does not apply to methods without a card form", () => {
    expect(cardFormBlocksOrder({ ...base, usesCardForm: false, status: null, incomplete: true })).toBeNull();
  });
});
