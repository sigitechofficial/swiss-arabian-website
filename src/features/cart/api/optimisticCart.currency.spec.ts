import { beforeEach, describe, expect, it, vi } from "vitest";

const addCartItem = vi.hoisted(() => vi.fn());
const insiderAddToCart = vi.hoisted(() => vi.fn());
vi.mock("./cart.service", () => ({
  addCartItem,
  getActiveCart: vi.fn(),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}));
vi.mock("@/lib/insider", () => ({ insiderAddToCart, insiderRemoveFromCart: vi.fn() }));

import { useCartStore } from "@/stores/useCartStore";
import { addItemOptimistic } from "./optimisticCart";

const line = { slug: "oud", title: "Oud", unitPrice: 10.12 };

beforeEach(() => {
  addCartItem.mockReset();
  insiderAddToCart.mockReset();
  useCartStore.setState({ lines: [] });
});

describe("early bag lines and the currency", () => {
  it("shows the line at once in its own currency (Kuwait: KWD)", async () => {
    addCartItem.mockResolvedValue(null);
    addItemOptimistic({ sku: "OUD", variantId: "v-oud", quantity: 1, line: { ...line, currency: "KWD" } });
    expect(useCartStore.getState().lines).toEqual([
      expect.objectContaining({ variantId: "v-oud", currency: "KWD", unitPrice: 10.12 }),
    ]);
    // Let the queued server call settle so the next case starts from an idle queue.
    await vi.waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(1));
  });

  it("adds on the server but shows no early line when the currency is not known", async () => {
    addCartItem.mockResolvedValue(null);
    addItemOptimistic({ sku: "OUD", variantId: "v-oud", quantity: 1, line: { ...line, currency: null } });
    expect(useCartStore.getState().lines).toEqual([]);
    await vi.waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(1));
    // No Insider add-to-cart either: it would be reported in a guessed currency.
    expect(insiderAddToCart).not.toHaveBeenCalled();
  });
});
