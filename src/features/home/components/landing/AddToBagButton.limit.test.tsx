import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useCartStore } from "@/stores/useCartStore";
import { AddToBagButton } from "./AddToBagButton";

const addToCart = vi.hoisted(() => vi.fn());
vi.mock("@/features/cart", () => ({ useAddToCart: () => ({ addToCart }) }));
vi.mock("@/features/markets/hooks/useMarketMerchSettings", () => ({
  useMarketMerchSettings: () => ({ maxQuantityPerLine: 9, isLoading: false }),
}));

const product = {
  id: "p1",
  slug: "shaghaf-oud",
  title: "SHAGHAF OUD",
  sku: "SHAG001",
  variantId: "v1",
  price: 110,
  currency: "AED",
} as unknown as ProductSummary;

function bagWith(quantity: number) {
  useCartStore.setState({
    lines: [{ variantId: "v1", slug: "shaghaf-oud", quantity, title: "SHAGHAF OUD" } as never],
  });
}

/** Owner, 2026-12-21: tapping Add kept going past the limit until the bag refused. */
describe("product card Add: stops at the per-order limit", () => {
  afterEach(() => {
    cleanup();
    addToCart.mockClear();
    useCartStore.setState({ lines: [] });
  });

  it("adds while the bag line has room", () => {
    bagWith(8);
    render(<AddToBagButton product={product} />);
    const button = screen.getByRole("button", { name: /Add to bag: SHAGHAF OUD/i });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(addToCart).toHaveBeenCalledTimes(1);
  });

  it("is off and says the limit once the line holds it, and sends nothing", () => {
    bagWith(9);
    render(<AddToBagButton product={product} />);
    const button = screen.getByRole("button", { name: /Limit 9 per order: SHAGHAF OUD/i });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(addToCart).not.toHaveBeenCalled();
  });
});
