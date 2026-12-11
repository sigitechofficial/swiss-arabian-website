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

  it("already in the bag: the picker still starts at 1, says how many are in the bag, and Add adds the picked count", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 2, maxQuantity: 9, remote: true };
    const { result } = renderHook(() => useProductPurchase(product, line));
    expect(result.current.displayQty).toBe(1);
    expect(result.current.inBag).toBe(2);
    act(() => result.current.increase());
    act(() => result.current.increase());
    expect(result.current.displayQty).toBe(3);
    // The picker never edits the bag line.
    expect(setQuantityOptimistic).not.toHaveBeenCalled();
    expect(updateQuantity).not.toHaveBeenCalled();
    let outcome: ReturnType<typeof result.current.add> | undefined;
    act(() => {
      outcome = result.current.add();
    });
    expect(outcome).toEqual({ status: "added", quantity: 3 });
    expect(addToCart).toHaveBeenCalledWith(expect.objectContaining({ variantId: "v1", quantity: 3 }));
    // The next tap starts again from 1.
    expect(result.current.displayQty).toBe(1);
  });

  it("already in the bag: the picker stops at the room left on the line", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 7, maxQuantity: 9, remote: true };
    const { result } = renderHook(() => useProductPurchase(product, line));
    act(() => result.current.setDisplayQuantity(5));
    expect(result.current.displayQty).toBe(2);
    expect(result.current.canIncrease).toBe(false);
  });

  it("refuses to add past the stock limit", () => {
    const line: CartLine = { variantId: "v1", slug: "berry-crush", title: "Berry Crush", unitPrice: 63, currency: "AED", quantity: 2, maxQuantity: 2 };
    const { result } = renderHook(() => useProductPurchase(product, line));
    expect(result.current.canIncrease).toBe(false);
    expect(result.current.add()).toEqual({ status: "full", maxQuantity: 2, limitedBy: undefined });
    expect(addToCart).not.toHaveBeenCalled();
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

  it("in the bag, follows the line's own limit and says which one is full", () => {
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
    expect(result.current.add()).toEqual({ status: "full", maxQuantity: 9, limitedBy: "LINE_LIMIT" });
  });

  it("asks for a stock alert when the product can't be bought", () => {
    const { result } = renderHook(() => useProductPurchase({ ...product, inStock: false }, undefined));
    expect(result.current.needsAlert).toBe(true);
    expect(result.current.unavailable).toBe(false);
    const { result: noPrice } = renderHook(() => useProductPurchase({ ...product, price: null }, undefined));
    expect(noPrice.current.unavailable).toBe(true);
  });
});
