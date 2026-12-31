import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { useBagRefreshOnReturn } from "./useBagRefreshOnReturn";

const api = vi.hoisted(() => ({ getActiveCart: vi.fn(), applyServerCart: vi.fn() }));
vi.mock("../api/cart.service", () => ({ getActiveCart: api.getActiveCart }));
vi.mock("../api/applyServerCart", () => ({ applyServerCart: api.applyServerCart }));

const cart = { cartId: "c1" };
const line = { variantId: "v1", quantity: 1 } as never;
const back = () => document.dispatchEvent(new Event("visibilitychange"));

describe("useBagRefreshOnReturn", () => {
  beforeEach(() => {
    api.getActiveCart.mockReset().mockResolvedValue(cart);
    api.applyServerCart.mockReset();
    window.history.replaceState(null, "", "/cart");
    useCartStore.setState({ cartId: "c1", lines: [line], syncing: false, checkedAt: Date.now() - 60_000 });
  });
  afterEach(() => useCartStore.setState({ cartId: null, lines: [], unavailableLines: [], checkedAt: null }));

  it("reads the bag again when the shopper returns to the tab", async () => {
    renderHook(() => useBagRefreshOnReturn());
    back();
    await waitFor(() => expect(api.applyServerCart).toHaveBeenCalledWith(cart));
  });

  it("leaves a bag checked moments ago, an empty bag and checkout alone", () => {
    renderHook(() => useBagRefreshOnReturn());
    useCartStore.setState({ checkedAt: Date.now() });
    back();
    useCartStore.setState({ checkedAt: 1, lines: [] });
    back();
    useCartStore.setState({ lines: [line] });
    window.history.replaceState(null, "", "/~URD1/ar/checkout");
    back();
    expect(api.getActiveCart).not.toHaveBeenCalled();
  });

  it("at checkout only lets go of held items that left the bag; lines and quote stay", async () => {
    const held = (cartItemId: string) => ({ cartItemId, variantId: cartItemId, quantity: 1 }) as never;
    window.history.replaceState(null, "", "/~URD1/ar/checkout");
    useCartStore.setState({ unavailableLines: [held("gone"), held("stays"), held("sold-again")] });
    api.getActiveCart.mockResolvedValue({ cartId: "c1", items: [{ cartItemId: "sold-again" }], unavailableItems: [{ cartItemId: "stays" }] });
    renderHook(() => useBagRefreshOnReturn());
    back();
    await waitFor(() => expect(useCartStore.getState().unavailableLines.map((l) => l.cartItemId)).toEqual(["stays", "sold-again"]));
    expect(useCartStore.getState().lines).toEqual([line]);
    expect(api.applyServerCart).not.toHaveBeenCalled();
  });

  it("reads a bag again in which every item is held", async () => {
    useCartStore.setState({ lines: [], unavailableLines: [line] });
    renderHook(() => useBagRefreshOnReturn());
    back();
    await waitFor(() => expect(api.applyServerCart).toHaveBeenCalledWith(cart));
  });

  it("drops its answer when the bag changed meanwhile", async () => {
    let answer: (value: unknown) => void = () => {};
    api.getActiveCart.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderHook(() => useBagRefreshOnReturn());
    back();
    useCartStore.setState({ checkedAt: Date.now() });
    answer(cart);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(api.applyServerCart).not.toHaveBeenCalled();
  });
});
