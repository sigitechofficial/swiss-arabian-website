import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardFormBlocksOrder, isWalletSubmit } from "./inlineCardState";
import { CHECKOUT_SUBMIT_ENDED_EVENT, placeOrderForPayment } from "../hooks/useInlinePaymobCard";

/**
 * Azure dev 2026-12-14, owner's iPhone: Apple Pay (Stripe) confirmed, but the checkout's card-form
 * checks (card form not filled in) stopped the order, so nothing was paid and Apple showed
 * "Payment Not Completed". A wallet-confirmed payment brings its own card.
 */
describe("cardFormBlocksOrder", () => {
  const base = { usesCardForm: true, covered: false, walletConfirmed: false, status: "ready" as const, incomplete: false };

  it("keeps the card checks for a card paid in the form on this page", () => {
    expect(cardFormBlocksOrder({ ...base, incomplete: true })).toBe("incomplete");
    expect(cardFormBlocksOrder({ ...base, status: "failed" })).toBe("failed");
    expect(cardFormBlocksOrder({ ...base, status: null })).toBe("loading");
    expect(cardFormBlocksOrder(base)).toBeNull();
  });

  it("skips them for Apple Pay / Google Pay (Stripe): empty card fields never stop the wallet's order", () => {
    expect(cardFormBlocksOrder({ ...base, walletConfirmed: true, incomplete: true })).toBeNull();
    expect(cardFormBlocksOrder({ ...base, walletConfirmed: true, status: null, incomplete: true })).toBeNull();
  });

  it("does not apply to methods without a card form", () => {
    expect(cardFormBlocksOrder({ ...base, usesCardForm: false, status: null, incomplete: true })).toBeNull();
  });
});

describe("the wallet's submit is marked as wallet-confirmed only while it runs", () => {
  let form: HTMLFormElement;
  let seenDuringSubmit: boolean | null;
  beforeEach(() => {
    vi.useFakeTimers();
    seenDuringSubmit = null;
    form = document.createElement("form");
    form.id = "checkout-form";
    form.requestSubmit = vi.fn(() => {
      seenDuringSubmit = isWalletSubmit();
    });
    document.body.append(form);
  });
  afterEach(() => {
    form.remove();
    vi.useRealTimers();
  });

  it("is set for the wallet's submit and cleared when the submit ends", async () => {
    expect(isWalletSubmit()).toBe(false);
    const placed = placeOrderForPayment();
    expect(seenDuringSubmit).toBe(true);
    window.dispatchEvent(new CustomEvent("sa-inline-pay", { detail: { orderId: "ord-1" } }));
    await expect(placed).resolves.toBe("ord-1");
    expect(isWalletSubmit()).toBe(false);
  });

  it("is cleared when the form stopped the submit (missing field), and the wallet hears at once", async () => {
    const placed = placeOrderForPayment();
    window.dispatchEvent(new CustomEvent(CHECKOUT_SUBMIT_ENDED_EVENT));
    await vi.advanceTimersByTimeAsync(0);
    await expect(placed).resolves.toBeNull();
    expect(isWalletSubmit()).toBe(false);
  });
});
