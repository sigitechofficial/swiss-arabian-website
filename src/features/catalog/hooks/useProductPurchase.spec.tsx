import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartLine } from "@/stores/useCartStore";
import type { ProductSummary } from "../types/product";
import { useProductPurchase } from "./useProductPurchase";

const addToCart = vi.hoisted(() => vi.fn());
const setQuantityOptimistic = vi.hoisted(() => vi.fn());
const updateQuantity = vi.hoisted(() => vi.fn());
const market = vi.hoisted(() => ({ maxQuantityPerLine: 9 as number | null }));

vi.mock("@/features/cart", () => ({
  useAddToCart: () => ({ addToCart }),
  setQuantityOptimistic,
}));
vi.mock("@/features/cart/hooks/useRemoveBagLine", () => ({
  // As the real one: a server line through the optimistic cart, a local one in the store.
  useSetBagLineQuantity: () => (line: CartLine, quantity: number) =>
    line.remote ? setQuantityOptimistic(line.variantId, quantity) : updateQuantity(line.variantId, quantity),
}));
vi.mock("@/features/markets/hooks/useMarketMerchSettings", () => ({
  useMarketMerchSettings: () => ({ maxQuantityPerLine: market.maxQuantityPerLine }),
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (select: (s: { updateQuantity: typeof updateQuantity }) => unknown) =>
    select({ updateQuantity }),
}));

const product: ProductSummary = {
  id: "p1",
  slug: "berry-crush",
  title: "Berry Crush",
  price: 63,
  currency: "AED",
  sku: "SKU1",
  variantId: "v1",
  isSellable: true,
  inStock: true,
};

beforeEach(() => {
  addToCart.mockReset();
  setQuantityOptimistic.mockReset();
  updateQuantity.mockReset();
  market.maxQuantityPerLine = 9;
});

describe("useProductPurchase", () => {
  it("picks 1 up to the market's per-line limit before the product is in the bag, and adds that many", () => {
    const { result } = renderHook(() => useProductPurchase(product, undefined));
    expect(result.current.displayQty).toBe(1);
    expect(result.current.canDecrease).toBe(false);
    act(() => result.current.increase());
    act(() => result.current.increase());
    expect(result.current.displayQty).toBe(3);
    act(() => result.current.setDisplayQuantity(40));
    expect(result.current.displayQty).toBe(9);
    let outcome: ReturnType<typeof result.current.add> | undefined;
    act(() => {
      outcome = result.current.add();
    });
    expect(outcome).toEqual({ status: "added", quantity: 9 });
    expect(addToCart).toHaveBeenCalledWith(expect.objectContaining({ variantId: "v1", quantity: 9 }));
  });

  it("in the bag: the picker shows the bag's count and changes the line, as the product cards (owner 2027-01-01)", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 2, maxQuantity: 9, remote: true };
    const { result } = renderHook(() => useProductPurchase(product, line));
    expect(result.current.editsLine).toBe(true);
    expect(result.current.displayQty).toBe(2);
    act(() => result.current.increase());
    expect(setQuantityOptimistic).toHaveBeenCalledWith("v1", 3);
    act(() => result.current.decrease());
    expect(setQuantityOptimistic).toHaveBeenLastCalledWith("v1", 1);
    // Never under 1 here: a line is removed in the bag.
    act(() => result.current.setDisplayQuantity(0));
    expect(setQuantityOptimistic).toHaveBeenLastCalledWith("v1", 1);
  });

  it("in the bag: the button opens the bag and adds nothing", async () => {
    const { useUiStore } = await import("@/stores/useUiStore");
    useUiStore.getState().setCartOpen(false);
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 2, maxQuantity: 9, remote: true };
    const { result } = renderHook(() => useProductPurchase(product, line));
    let outcome: ReturnType<typeof result.current.add> | undefined;
    act(() => {
      outcome = result.current.add();
    });
    expect(outcome).toEqual({ status: "opened" });
    expect(addToCart).not.toHaveBeenCalled();
    expect(useUiStore.getState().cartOpen).toBe(true);
  });

  it("in the bag: the picker stops at the line's limit (stock)", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 2, maxQuantity: 2 };
    const { result } = renderHook(() => useProductPurchase(product, line));
    expect(result.current.canIncrease).toBe(false);
    act(() => result.current.setDisplayQuantity(5));
    // A local line: the store, and never past the 2 in stock (already 2: nothing to change).
    expect(updateQuantity).not.toHaveBeenCalled();
  });

  it("a local line in the bag changes in the store", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 3, maxQuantity: 9 };
    const { result } = renderHook(() => useProductPurchase(product, line));
    act(() => result.current.setDisplayQuantity(12));
    expect(updateQuantity).toHaveBeenCalledWith("v1", 9);
  });

  it("stops at the market's own limit, not a number of the website's (UAE-G461)", () => {
    // A launch limit of 3: the picker stops at 3. The old code stopped at a fixed 9.
    market.maxQuantityPerLine = 3;
    const { result } = renderHook(() => useProductPurchase(product, undefined));
    act(() => result.current.setDisplayQuantity(8));
    expect(result.current.displayQty).toBe(3);
    expect(result.current.canIncrease).toBe(false);
    expect(result.current.maxQuantity).toBe(3);

    // A corporate market without a limit: the picker goes past 9.
    market.maxQuantityPerLine = null;
    const { result: open } = renderHook(() => useProductPurchase(product, undefined));
    act(() => open.current.setDisplayQuantity(20));
    expect(open.current.displayQty).toBe(20);
    expect(open.current.canIncrease).toBe(true);
  });

  it("in the bag at the line's own limit: + is off", () => {
    const line: CartLine = {
      variantId: "v1",
      slug: "berry-crush",
      title: "Berry Crush",
      unitPrice: 63,
      currency: "AED",
      quantity: 9,
      maxQuantity: 9,
      limitedBy: "LINE_LIMIT",
      remote: true,
    };
    const { result } = renderHook(() => useProductPurchase(product, line));
    expect(result.current.canIncrease).toBe(false);
    expect(result.current.room.full).toBe(true);
  });

  it("asks for a stock alert when the product can't be bought", () => {
    const { result } = renderHook(() => useProductPurchase({ ...product, inStock: false }, undefined));
    expect(result.current.needsAlert).toBe(true);
    expect(result.current.unavailable).toBe(false);
    const { result: noPrice } = renderHook(() => useProductPurchase({ ...product, price: null }, undefined));
    expect(noPrice.current.unavailable).toBe(true);
  });
});
