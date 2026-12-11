import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Applicable = {
  data?: { recommendations?: { heading: string | null; products: Array<{ productId: string }> } } | null;
  isSuccess: boolean;
  isError: boolean;
};
const state = vi.hoisted(() => ({
  cartId: "cart-1" as string | null,
  lines: 2,
  applicable: { data: undefined, isSuccess: false, isError: false } as Applicable,
}));
vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => state.applicable,
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (pick: (s: { cartId: string | null; lines: unknown[] }) => unknown) =>
    pick({ cartId: state.cartId, lines: Array.from({ length: state.lines }) }),
}));

import { QUICK_ADD_DEBOUNCE_MS, QUICK_ADD_WAIT_MS, useQuickAddPicks } from "./useQuickAddPicks";

const answer = (heading: string | null, ids: string[]): Applicable => ({
  data: { recommendations: { heading, products: ids.map((productId) => ({ productId })) } },
  isSuccess: true,
  isError: false,
});

beforeEach(() => {
  vi.useFakeTimers();
  state.cartId = "cart-1";
  state.lines = 2;
  state.applicable = { data: undefined, isSuccess: false, isError: false };
});
afterEach(() => vi.useRealTimers());

describe("useQuickAddPicks (QA-70: one product, one list)", () => {
  it("waits for the bag's offers, then gives the shown list's ids sorted", () => {
    const { result, rerender } = renderHook(() => useQuickAddPicks());
    expect(result.current.settled).toBe(false);
    state.applicable = answer("Best sellers", ["b", "a", "b"]);
    rerender();
    expect(result.current.shownIdList).toEqual(["a", "b"]);
    expect(result.current.settled).toBe(false);
    act(() => vi.advanceTimersByTime(QUICK_ADD_DEBOUNCE_MS));
    rerender();
    expect(result.current.ids).toEqual(["a", "b"]);
    expect(result.current.settled).toBe(true);
  });

  it("a list with no heading is not shown, so nothing is left out", () => {
    state.applicable = answer(null, ["a"]);
    const { result } = renderHook(() => useQuickAddPicks());
    expect(result.current.ids).toEqual([]);
    expect(result.current.settled).toBe(true);
  });

  it("fails open: an error or the wait running out settles with no ids", () => {
    state.applicable = { data: undefined, isSuccess: false, isError: true };
    expect(renderHook(() => useQuickAddPicks()).result.current).toMatchObject({ ids: [], settled: true });

    state.applicable = { data: undefined, isSuccess: false, isError: false };
    const slow = renderHook(() => useQuickAddPicks());
    expect(slow.result.current.settled).toBe(false);
    act(() => vi.advanceTimersByTime(QUICK_ADD_WAIT_MS));
    expect(slow.result.current).toMatchObject({ ids: [], settled: true });
  });

  it("no bag lines: settled at once", () => {
    state.cartId = null;
    state.lines = 0;
    expect(renderHook(() => useQuickAddPicks()).result.current.settled).toBe(true);
  });

  it("lines known before the bag's id (loaded from the device): waits, and the clock waits for the id", () => {
    state.cartId = null;
    const { result, rerender } = renderHook(() => useQuickAddPicks());
    act(() => vi.advanceTimersByTime(QUICK_ADD_WAIT_MS * 3));
    expect(result.current.settled).toBe(false);
    state.cartId = "cart-1";
    rerender();
    act(() => vi.advanceTimersByTime(QUICK_ADD_WAIT_MS - 1));
    expect(result.current.settled).toBe(false);
    state.applicable = answer("Best sellers", ["a"]);
    rerender();
    act(() => vi.advanceTimersByTime(QUICK_ADD_DEBOUNCE_MS));
    rerender();
    expect(result.current).toMatchObject({ ids: ["a"], settled: true });
  });

  it("a bag edit that changes the picks sends the new list once, after the debounce", () => {
    state.applicable = answer("Best sellers", ["a"]);
    const { result, rerender } = renderHook(() => useQuickAddPicks());
    expect(result.current.ids).toEqual(["a"]);
    state.applicable = answer("Best sellers", ["c"]);
    rerender();
    state.applicable = answer("Best sellers", ["c", "d"]);
    rerender();
    expect(result.current.ids).toEqual(["a"]);
    expect(result.current.shownIdList).toEqual(["c", "d"]);
    act(() => vi.advanceTimersByTime(QUICK_ADD_DEBOUNCE_MS));
    rerender();
    expect(result.current.ids).toEqual(["c", "d"]);
  });
});
