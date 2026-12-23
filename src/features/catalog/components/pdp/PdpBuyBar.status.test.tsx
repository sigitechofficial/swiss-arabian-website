import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { PdpBuyBar } from "./PdpBuyBar";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

const add = vi.hoisted(() => vi.fn());
vi.mock("../../hooks/useProductPurchase", () => ({
  useProductPurchase: () => ({
    needsAlert: false,
    unavailable: false,
    displayQty: 1,
    canDecrease: false,
    canIncrease: true,
    maxQuantity: null,
    room: { limit: null, limitedBy: "LINE_LIMIT", inBag: 0, full: false },
    decrease: vi.fn(),
    increase: vi.fn(),
    setDisplayQuantity: vi.fn(),
    add,
  }),
}));
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({ WishlistHeartButton: () => null }));

const product = {
  id: "p1",
  slug: "zikariyat-el-habayab",
  title: "ZIKARIYAT EL HABAYAB",
  sku: "ZHAB006101",
  price: 40,
  currency: "AED",
} as unknown as CatalogProduct;

/**
 * Adding on the product page left "Added ZIKARIYAT EL HABAYAB to your bag." under the button for as
 * long as the page was open: in English on every site, said before the bag accepted the item, and
 * beside the bag's own "Added to your bag" message. The bag's message is the one confirmation; the
 * page keeps a line only when the bag already holds the most the shopper can buy.
 */
describe("product page add-to-bag status", () => {
  beforeAll(() => {
    // The bar measures itself to dock on phones; jsdom has no ResizeObserver.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    cleanup();
    add.mockReset();
  });

  it("leaves no lasting line when the item is added", () => {
    add.mockReturnValue({ status: "added", quantity: 1 });
    render(<PdpBuyBar product={product} cartLine={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText(/to your bag\./)).toBeNull();
  });

  it("says so when the bag already has the most the shopper can buy", () => {
    add.mockReturnValue({ status: "full", maxQuantity: 2, limitedBy: "LINE_LIMIT" });
    render(<PdpBuyBar product={product} cartLine={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));
    expect(screen.getByRole("status").textContent).not.toBe("");
  });
});
