import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: { percent?: number }) => (key === "promo.percentOff" ? `${values?.percent}% off` : key),
}));
const promo = vi.hoisted(() => ({ price: null as number | null, percent: null as number | null }));
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", async () => {
  const { productDisplayPrice } = await import("../utils/displayPrice");
  return { useProductDisplayPrice: (product: never) => productDisplayPrice(product, promo.price, promo.percent) };
});
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({
  WishlistHeartButton: ({ productId }: { productId: string }) => <button type="button">heart {productId}</button>,
}));

import { CardCorner } from "./CardCorner";
import { ShopperPrice } from "./ShopperPrice";

const sale = { id: "p1", title: "Tobacco 01", price: 21, currency: "KWD", markdown: { compareAtPrice: 30, percentOff: 30 } };

describe("CardCorner: the heart, then the percentage off, on every product card", () => {
  it("puts the badge under the product's heart, in one column", () => {
    render(<CardCorner product={sale} />);
    const badge = screen.getByText("30% off").closest("[data-sale-tag]")!;
    const corner = badge.parentElement!;
    expect(corner.className).toContain("flex-col");
    expect([...corner.children]).toEqual([screen.getByRole("button", { name: "heart p1" }), badge]);
    // Phones and tablets show the number alone; a screen reader still hears the words.
    expect(screen.getByText("-30%")).toHaveAttribute("aria-hidden", "true");
  });

  it("takes the page's own heart instead (wishlist)", () => {
    render(<CardCorner product={sale} heart={<button type="button">mine</button>} />);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["mine"]);
  });

  it("keeps the heart alone when nothing is marked down", () => {
    const { container } = render(<CardCorner product={{ ...sale, markdown: null }} />);
    expect(container.querySelector("[data-sale-tag]")).toBeNull();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("puts an automatic offer's own percentage there too, as a markdown's (owner 2026-12-17)", () => {
    promo.price = 24.5;
    promo.percent = 50;
    render(<CardCorner product={{ id: "p2", title: "Oud & Raspberry", price: 49, currency: "AED", markdown: null }} />);
    promo.price = null;
    promo.percent = null;
    expect(screen.getByText("50% off").closest("[data-sale-tag]")).not.toBeNull();
  });

  it("never shows another offer's percentage (a bundle's 20%) as this price's", () => {
    promo.price = 216;
    promo.percent = 20;
    const { container } = render(<CardCorner product={{ id: "p3", title: "Amber", price: 240, currency: "AED", markdown: null }} />);
    promo.price = null;
    promo.percent = null;
    expect(container.querySelector("[data-sale-tag]")).toBeNull();
  });

  it("shows no percentage when an automatic offer sets the price and the server names none", () => {
    promo.price = 18;
    const { container } = render(<CardCorner product={sale} />);
    promo.price = null;
    expect(container.querySelector("[data-sale-tag]")).toBeNull();
  });

  it("the card's price then keeps the old price without repeating the percentage", () => {
    render(<ShopperPrice product={sale} showPercent={false} />);
    expect(screen.getByText("KWD 30.000").closest("s")).not.toBeNull();
    expect(screen.queryByText("30% off")).toBeNull();
  });
});
