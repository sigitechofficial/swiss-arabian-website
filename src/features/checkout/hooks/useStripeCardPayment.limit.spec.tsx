import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inlineCardFormStatus } from "../utils/inlineCardState";

/**
 * Owner, Azure dev 2026-12-18: a card form must never wait silently. Stripe's form that never
 * reports ready (Stripe.js blocked or never answering) is said at CARD_FORM_LIMIT_MS with Try
 * again; a load error is retried by itself first; a form that still comes clears the message.
 */
const elements = vi.hoisted(() => ({ state: { type: "loading" } as { type: string } }));
vi.mock("@stripe/react-stripe-js/checkout", () => ({ useCheckoutElements: () => elements.state }));
const reported = vi.hoisted(() => vi.fn());
vi.mock("../utils/cardFormIssue", async (original) => ({
  ...(await original<typeof import("../utils/cardFormIssue")>()),
  reportCardFormEvent: reported,
}));

import { useStripeCardPayment } from "./useStripeCardPayment";
import { CARD_FORM_AUTO_RETRY_MS, CARD_FORM_LIMIT_MS } from "../utils/cardFormIssue";

const rounds = (used = 0) => ({ autoRetriesUsed: used, retry: vi.fn(), autoRetry: vi.fn() });

describe("Stripe card form that does not load", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reported.mockClear();
    elements.state = { type: "loading" };
  });
  afterEach(() => vi.useRealTimers());

  it("says it did not load at the limit, offers Try again, and clears when the form comes", () => {
    const r = rounds();
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "", rounds: r }));
    act(() => vi.advanceTimersByTime(CARD_FORM_LIMIT_MS - 1));
    expect(result.current.loadFailed).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.loadFailed).toBe(true);
    expect(result.current.retry).toBe(r.retry);
    expect(inlineCardFormStatus()).toBe("failed");
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ provider: "stripe", reason: "frame_timeout", stage: "script" }));

    act(() => result.current.onReady());
    expect(result.current.loadFailed).toBe(false);
    expect(inlineCardFormStatus()).toBe("ready");
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ provider: "stripe", outcome: "recovered" }));
  });

  it("a load error is retried by itself while retries are left, without a message", () => {
    const r = rounds(0);
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "", rounds: r }));
    act(() => result.current.onLoadError());
    expect(result.current.loadFailed).toBe(false);
    act(() => vi.advanceTimersByTime(CARD_FORM_AUTO_RETRY_MS[0]));
    expect(r.autoRetry).toHaveBeenCalledTimes(1);
  });

  it("a load error after the retries are used is said at once", () => {
    const r = rounds(CARD_FORM_AUTO_RETRY_MS.length);
    const { result } = renderHook(() => useStripeCardPayment({ orderId: "", rounds: r }));
    act(() => result.current.onLoadError());
    expect(result.current.loadFailed).toBe(true);
    expect(reported).toHaveBeenCalledWith(expect.objectContaining({ provider: "stripe", reason: "mount_failed", outcome: "failed" }));
  });
});
