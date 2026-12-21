import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { bundleTags } from "../utils/bundleTags";

const setQuantityOptimistic = vi.hoisted(() => vi.fn());
const removeItemOptimistic = vi.hoisted(() => vi.fn());

vi.mock("../api/optimisticCart", () => ({ setQuantityOptimistic, removeItemOptimistic }));
vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: undefined }),
}));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ currencyCode: "AED" }),
}));

import { isRemoteLine, useBag } from "./useBag";

function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client: new QueryClient() }, children);
}

const local: CartLine = { variantId: "v-local", slug: "a", title: "A", unitPrice: 50, currency: "AED", quantity: 1 };
const remote: CartLine = { ...local, variantId: "v-remote", cartItemId: "ci-1", remote: true, quantity: 2 };

describe("useBag", () => {
  beforeEach(() => {
    setQuantityOptimistic.mockReset();
    removeItemOptimistic.mockReset();
    useCartStore.setState({ lines: [local, remote], totals: null, syncing: false, validation: null, promotions: null });
  });

  it("tells server-backed lines from local ones", () => {
    expect(isRemoteLine(remote)).toBe(true);
    expect(isRemoteLine(local)).toBe(false);
  });

  it("changes quantities through the API for remote lines and locally otherwise", () => {
    const { result } = renderHook(() => useBag(), { wrapper });
    act(() => result.current.setLineQuantity(remote, 3));
    expect(setQuantityOptimistic).toHaveBeenCalledWith("v-remote", 3);
    act(() => result.current.setLineQuantity(local, 4));
    expect(setQuantityOptimistic).toHaveBeenCalledTimes(1);
    expect(useCartStore.getState().lines.find((l) => l.variantId === "v-local")?.quantity).toBe(4);
  });

  it("removes remote lines through the API and local lines from the store", () => {
    const { result } = renderHook(() => useBag(), { wrapper });
    act(() => result.current.removeLine(remote));
    expect(removeItemOptimistic).toHaveBeenCalledWith("v-remote");
    act(() => result.current.removeLine(local));
    expect(useCartStore.getState().lines.some((l) => l.variantId === "v-local")).toBe(false);
  });

  it("blocks checkout while syncing or when a line can't be sold", () => {
    useCartStore.setState({ syncing: true });
    expect(renderHook(() => useBag(), { wrapper }).result.current.checkoutBlocked).toBe(true);
    useCartStore.setState({ syncing: false, lines: [{ ...remote, isSellable: false }] });
    const { result } = renderHook(() => useBag(), { wrapper });
    expect(result.current.checkoutBlocked).toBe(true);
    expect(result.current.allUnavailable).toBe(true);
  });

  it("shows no amount due without a server quote, never one summed from stored prices (UAE-G461)", () => {
    // After a reload or a failed sync the lines still carry yesterday's prices (2 × 50 + 50):
    // that is not what is due (no discounts, delivery or tax), so the bag says "updating".
    const { result } = renderHook(() => useBag(), { wrapper });
    expect(result.current.quotePending).toBe(true);
    expect(result.current.amountDue).toBeNull();
    expect(result.current.subtotal).toBeNull();
    expect(result.current.currency).toBe("AED");
  });

  it("shows the server quote's amount due once it has one", () => {
    useCartStore.setState({
      totals: {
        subtotal: 150,
        total: 140,
        discount: 10,
        shipping: 0,
        tax: 0,
        amountPayable: 140,
        currency: "AED",
        itemCount: 2,
        totalQty: 3,
      },
    });
    const { result } = renderHook(() => useBag(), { wrapper });
    expect(result.current.quotePending).toBe(false);
    expect(result.current.amountDue).toBe(140);
    expect(result.current.subtotal).toBe(150);
  });

  it("shows the order's total, not 0.00, when a gift card pays the order (2026-12-21)", () => {
    useCartStore.setState({
      totals: {
        subtotal: 460,
        total: 460,
        discount: 0,
        shipping: 0,
        tax: 0,
        amountPayable: 0,
        currency: "AED",
        itemCount: 3,
        totalQty: 3,
      },
      promotions: {
        giftCards: [{ maskedCode: "••••JZNR", appliedAmount: "460.00", currency: "AED" }],
      } as never,
    });
    const { result } = renderHook(() => useBag(), { wrapper });
    expect(result.current.amountDue).toBe(460);
  });

  it("shows the order's total when points pay part of it", () => {
    useCartStore.setState({
      totals: {
        subtotal: 300,
        total: 300,
        discount: 0,
        shipping: 0,
        tax: 0,
        amountPayable: 250,
        currency: "AED",
        itemCount: 1,
        totalQty: 1,
      },
      loyaltyRedemption: { appliedPoints: 500 } as never,
    });
    const { result } = renderHook(() => useBag(), { wrapper });
    expect(result.current.amountDue).toBe(300);
  });
});

describe("bundleTags", () => {
  it("splits a bundle label and emphasises the saving", () => {
    expect(bundleTags("Bundle of 3 · 20% off")).toEqual([
      { text: "Bundle of 3", strong: false },
      { text: "20% off", strong: true },
    ]);
    expect(bundleTags(null)).toEqual([]);
  });
});
