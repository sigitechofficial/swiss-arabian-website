import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inlineCardFormStatus } from "../utils/inlineCardState";

const reset = vi.fn();
vi.mock("../utils/paymobPixel", async (original) => ({
  ...(await original<typeof import("../utils/paymobPixel")>()),
  // The script never arrives (blocked by the browser, a filtering network …).
  loadPaymobPixel: () => ({ promise: new Promise<void>(() => undefined), cancel: () => undefined }),
  resetPaymobPixel: () => reset(),
}));

import { CARD_FORM_LIMIT_MS, useInlinePaymobCard } from "./useInlinePaymobCard";

const props = {
  orderId: null,
  clientSecret: "secret",
  publicKey: "pk",
  elementId: "host",
  customStyle: {},
};

describe("Paymob card form that never loads (tester 2026-12-12)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is loading, then failed after the limit, and Try again starts it again", () => {
    const { result, unmount } = renderHook(() => useInlinePaymobCard(props));
    expect(result.current.failed).toBe(false);
    expect(inlineCardFormStatus()).toBe("loading");

    act(() => vi.advanceTimersByTime(CARD_FORM_LIMIT_MS));
    expect(result.current.failed).toBe(true);
    expect(inlineCardFormStatus()).toBe("failed");

    act(() => result.current.retry());
    expect(reset).toHaveBeenCalledTimes(1);
    expect(result.current.failed).toBe(false);
    expect(inlineCardFormStatus()).toBe("loading");

    unmount();
    // Another method chosen: no card form, nothing waits on one.
    expect(inlineCardFormStatus()).toBeNull();
  });
});
