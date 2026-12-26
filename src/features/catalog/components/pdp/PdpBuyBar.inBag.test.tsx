import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { PdpBuyBar } from "./PdpBuyBar";

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

const purchase = vi.hoisted(() => ({ inBag: 0, full: false }));
vi.mock("../../hooks/useProductPurchase", () => ({
  useProductPurchase: () => ({
    needsAlert: false,
    unavailable: false,
    displayQty: 1,
    inBag: purchase.inBag,
    canDecrease: false,
    canIncrease: true,
    maxQuantity: null,
    room: purchase.full
      ? { limit: 9, limitedBy: "LINE_LIMIT", inBag: 9, full: true }
      : { limit: null, limitedBy: "LINE_LIMIT", inBag: purchase.inBag, full: false },
    decrease: vi.fn(),
    increase: vi.fn(),
    setDisplayQuantity: vi.fn(),
    add: vi.fn(),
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
 * 2.6 (user, 2026-12-18: "why count is 1 on product page but 5 in cart?"). The picker is how many
 * Add to bag adds (owner, 2026-12-11), so it is named "Quantity to add" for screen readers; the bag's own count
 * is on the bag icon only.
 */
describe("product page: quantity to add", () => {
  beforeAll(() => {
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
    purchase.inBag = 0;
    purchase.full = false;
  });

  it("labels the picker as the quantity to add", () => {
    render(<PdpBuyBar product={product} cartLine={undefined} />);
    // For screen readers only: the page does not show the words (Swiss Arabian, 2026-12-24).
    expect(screen.getByText("Quantity to add").className).toBe("sr-only");
    // The number is read out with that label.
    expect(screen.getByLabelText("Quantity to add").textContent).toBe("1");
  });

  it("leaves what the bag holds to the bag icon: no second count on the page (owner, 2026-12-25)", () => {
    purchase.inBag = 5;
    render(<PdpBuyBar product={product} cartLine={undefined} />);
    expect(screen.queryByText(/In your bag/)).toBeNull();
    expect(screen.queryByRole("button", { name: "View bag" })).toBeNull();
    expect(screen.getByLabelText("Quantity to add").textContent).toBe("1");
  });

  it("simply turns Add to bag off once the bag holds the per-order limit; why is only read out (owner, 2026-12-26)", () => {
    purchase.full = true;
    render(<PdpBuyBar product={product} cartLine={undefined} />);
    const add = screen.getByRole("button", { name: /Max 9 in bag/i });
    expect(add).toBeDisabled();
    expect(add).toHaveAttribute("title", "Max 9 in bag");
    expect(screen.getByText("Add to bag")).toBeInTheDocument();
    expect(screen.getByText("Max 9 in bag")).toHaveClass("sr-only");
  });
});
