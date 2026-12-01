import { beforeEach, describe, expect, it, vi } from "vitest";

const addCartItem = vi.hoisted(() => vi.fn());
const getActiveCart = vi.hoisted(() => vi.fn());
const toastApiError = vi.hoisted(() => vi.fn());
vi.mock("./cart.service", () => ({
  addCartItem,
  getActiveCart,
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}));
vi.mock("@/lib/insider", () => ({ insiderAddToCart: vi.fn(), insiderRemoveFromCart: vi.fn() }));
vi.mock("@/lib/api/toastApiError", () => ({ toastApiError }));

import { useCartStore } from "@/stores/useCartStore";
import { addItemOptimistic } from "./optimisticCart";

const line = { slug: "oud", title: "Oud", unitPrice: 100, currency: "AED" };
const emptyCart = { cartId: "c1", items: [] };

beforeEach(() => {
  addCartItem.mockReset();
  getActiveCart.mockReset().mockResolvedValue(emptyCart);
  toastApiError.mockReset();
  useCartStore.setState({ lines: [] });
});

describe("the server's answer to an early bag line", () => {
  it("resolves true when the cart accepts the item", async () => {
    addCartItem.mockResolvedValue({ cartId: "c1", items: [] });
    await expect(addItemOptimistic({ variantId: "v-oud", quantity: 1, line })).resolves.toBe(true);
  });

  it("resolves false when the cart refuses it (out of stock), and the early line is taken back", async () => {
    addCartItem.mockRejectedValue(new Error("CART_ITEM_NOT_SELLABLE"));
    const confirmed = addItemOptimistic({ variantId: "v-oud", quantity: 1, line });
    // Shown at once...
    expect(useCartStore.getState().lines).toHaveLength(1);
    // ...and gone once the server says no.
    await expect(confirmed).resolves.toBe(false);
    expect(useCartStore.getState().lines.find((l) => l.variantId === "v-oud")?.quantity ?? 0).toBe(0);
    expect(toastApiError).toHaveBeenCalledTimes(1);
  });
});
