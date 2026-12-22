import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.fn();
vi.mock("@/components/ui/Toaster", () => ({ toast: (...args: unknown[]) => toast(...args) }));
vi.mock("../api/optimisticCart", () => ({ addItemOptimisticOutcome: vi.fn() }));
const market = vi.hoisted(() => ({ maxQuantityPerLine: 9 as number | null }));
vi.mock("@/features/markets/hooks/useMarketLineLimit", () => ({
  useMarketLineLimit: () => () => market.maxQuantityPerLine,
}));

import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { addItemOptimisticOutcome } from "../api/optimisticCart";
import { useAddToCart } from "./useAddToCart";

describe("useAddToCart", () => {
  beforeEach(() => {
    toast.mockReset();
    vi.mocked(addItemOptimisticOutcome).mockReset().mockResolvedValue("ADDED");
    useUiStore.getState().setCartOpen(false);
    useUiStore.getState().setCatalogContext(null);
    useCartStore.setState({ lines: [] });
  });

  it("keeps the bag closed and shows an Added to your bag message with a View bag button", async () => {
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ sku: "SKU-1", title: "Oud", currency: "AED" }));

    expect(useUiStore.getState().cartOpen).toBe(false);
    expect(toast).toHaveBeenCalledTimes(1);
    const [message, tone, action] = toast.mock.calls[0];
    expect(message).toBe("Added to your bag");
    expect(tone).toBe("success");
    expect(action.label).toBe("View bag");

    act(() => action.onClick());
    expect(useUiStore.getState().cartOpen).toBe(true);
  });

  it("gives the early bag line the product's own currency (Qatar: QAR)", async () => {
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ sku: "SKU-1", title: "Oud", price: 95, currency: "QAR" }));
    expect(addItemOptimisticOutcome).toHaveBeenCalledWith(
      expect.objectContaining({ line: expect.objectContaining({ unitPrice: 95, currency: "QAR" }) }),
    );
  });

  it("falls back to the selected market's currency, never to AED", async () => {
    useUiStore.getState().setCatalogContext({ zoneCode: "KWT", currencyCode: "KWD" });
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ sku: "SKU-1", title: "Oud", price: 10.12, currency: null }));
    expect(addItemOptimisticOutcome).toHaveBeenCalledWith(
      expect.objectContaining({ line: expect.objectContaining({ currency: "KWD" }) }),
    );
  });

  it("passes an unknown currency on as unknown (the bag waits for the server's line)", async () => {
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ sku: "SKU-1", title: "Oud", price: 95, currency: null }));
    expect(addItemOptimisticOutcome).toHaveBeenCalledWith(
      expect.objectContaining({ line: expect.objectContaining({ currency: null }) }),
    );
  });

  it("does not keep a client-only line whose currency is not known", async () => {
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ slug: "oud", title: "Oud", price: 95, currency: null }));
    expect(useCartStore.getState().lines.some((line) => line.slug === "oud")).toBe(false);
    expect(toast).toHaveBeenCalledWith(expect.any(String), "error");
  });

  it("shows no message when the bag is already open (the new line appears in it)", async () => {
    useUiStore.getState().setCartOpen(true);
    const { result } = renderHook(() => useAddToCart());
    await act(() => result.current.addToCart({ sku: "SKU-1", currency: "AED" }));
    expect(toast).not.toHaveBeenCalled();
    expect(useUiStore.getState().cartOpen).toBe(true);
  });

  // Owner 2026-12-22: quick taps on a card's Add ran the bag count past 9 before the bag answered.
  it("quick taps on a product not yet answered by the bag stop at the market's per-line limit", async () => {
    vi.mocked(addItemOptimisticOutcome).mockImplementation((input) => {
      // As the real one: the line shows at once, without the bag's own limit yet.
      useCartStore.getState().addLine({ variantId: input.variantId!, slug: "oud", title: "Oud", quantity: input.quantity, remote: true } as never);
      return new Promise(() => undefined);
    });
    const { result } = renderHook(() => useAddToCart());
    for (let i = 0; i < 12; i++) {
      await act(() => result.current.addToCart({ variantId: "v-oud", slug: "oud", title: "Oud", currency: "AED" }));
    }
    expect(addItemOptimisticOutcome).toHaveBeenCalledTimes(9);
    expect(useCartStore.getState().lines.find((l) => l.variantId === "v-oud")?.quantity).toBe(9);
    expect(toast).toHaveBeenLastCalledWith(expect.stringMatching(/9/), "error");
  });

  it("with no per-line limit in the market, the bag's answer decides", async () => {
    market.maxQuantityPerLine = null;
    const { result } = renderHook(() => useAddToCart());
    for (let i = 0; i < 12; i++) {
      await act(() => result.current.addToCart({ variantId: "v-free", title: "Oud", currency: "AED" }));
    }
    expect(addItemOptimisticOutcome).toHaveBeenCalledTimes(12);
    market.maxQuantityPerLine = 9;
  });
});
