import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "@/features/catalog/types/product";
import { useCartStore } from "@/stores/useCartStore";
import { AddToBagButton } from "./AddToBagButton";

const addToCart = vi.hoisted(() => vi.fn());
vi.mock("@/features/cart", () => ({ useAddToCart: () => ({ addToCart }) }));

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
    lines: [{ variantId: "v1", slug: "shaghaf-oud", quantity, maxQuantity: 9, limitedBy: "LINE_LIMIT", title: "SHAGHAF OUD" } as never],
  });
}

const quantityInBag = () => useCartStore.getState().lines[0]?.quantity;

/** Owner, 2026-12-24: once in the bag, the card's button becomes - 1 +. */
describe("product card: Add to bag, then its quantity", () => {
  afterEach(() => {
    cleanup();
    addToCart.mockReset();
    useCartStore.setState({ lines: [] });
  });

  it("adds one, then shows the quantity in the button's place and keeps the keyboard there", () => {
    addToCart.mockImplementation(() => bagWith(1));
    render(<AddToBagButton product={product} />);
    fireEvent.click(screen.getByRole("button", { name: "Add to bag: Shaghaf Oud" }));
    expect(addToCart).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: /Add to bag/ })).toBeNull();
    expect(screen.getByText("In your bag: 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Increase quantity of Shaghaf Oud" })).toHaveFocus();
  });

  it("changes the bag's own line with - and +", () => {
    bagWith(2);
    render(<AddToBagButton product={product} />);
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity of Shaghaf Oud" }));
    expect(quantityInBag()).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: "Decrease quantity of Shaghaf Oud" }));
    expect(quantityInBag()).toBe(2);
    expect(addToCart).not.toHaveBeenCalled();
  });

  it("brings Add to bag back when the last one is taken out", () => {
    bagWith(1);
    render(<AddToBagButton product={product} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Shaghaf Oud" }));
    expect(useCartStore.getState().lines).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Add to bag: Shaghaf Oud" })).toHaveFocus();
  });

  /** Owner, 2026-12-26: at the limit + is simply off; the words are only its tooltip and read out. */
  it("turns + off at the per-order limit and keeps the count", () => {
    bagWith(9);
    render(<AddToBagButton product={product} />);
    const more = screen.getByRole("button", { name: "Increase quantity of Shaghaf Oud" });
    expect(more).toHaveAttribute("aria-disabled", "true");
    expect(more).toHaveAttribute("title", "Max 9 in bag");
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("Max 9 in bag")).toHaveClass("sr-only");
    fireEvent.click(more);
    expect(quantityInBag()).toBe(9);
    fireEvent.click(screen.getByRole("button", { name: "Decrease quantity of Shaghaf Oud" }));
    expect(quantityInBag()).toBe(8);
    expect(more).not.toHaveAttribute("aria-disabled");
    more.focus();
    fireEvent.click(more);
    expect(quantityInBag()).toBe(9);
    expect(more).toHaveFocus();
  });
});
