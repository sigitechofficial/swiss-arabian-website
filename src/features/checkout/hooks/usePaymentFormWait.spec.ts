import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PAYMENT_FORM_WAIT_LIMIT_MS, usePaymentFormWait } from "./usePaymentFormWait";

/** Both brands' payment panels: a chosen method's form that never comes is said, never "Loading…" for good. */
describe("usePaymentFormWait", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is late after the limit, and a new wait (Try again, another method) starts its own count", () => {
    const { result, rerender } = renderHook(({ key }: { key: string | null }) => usePaymentFormWait(key), {
      initialProps: { key: "card|0" as string | null },
    });
    act(() => vi.advanceTimersByTime(PAYMENT_FORM_WAIT_LIMIT_MS - 1));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);

    rerender({ key: "card|1" });
    expect(result.current).toBe(false);
    rerender({ key: null });
    act(() => vi.advanceTimersByTime(PAYMENT_FORM_WAIT_LIMIT_MS * 2));
    expect(result.current).toBe(false);
  });
});
