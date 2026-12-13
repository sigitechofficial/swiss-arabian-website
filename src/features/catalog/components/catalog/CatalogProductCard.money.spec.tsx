import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
// The card's interactive controls need the bag and wishlist stores; only the price is under test.
vi.mock("@/features/home/components/landing/AddToBagButton", () => ({ AddToBagButton: () => null }));
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({ WishlistHeartButton: () => null }));
vi.mock("../pdp/StockAlertButton", () => ({ StockAlertButton: () => null }));
vi.mock("../ProductCardTags", () => ({ ProductCardTags: () => null }));

import { PromoLinePrice } from "@/features/promotions/components/PromoLinePrice";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import type { CatalogProduct } from "../../constants/catalogProducts";
import { CatalogProductCard } from "./CatalogProductCard";
import { aed } from "@/test/money";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

function product(price: number, currency: string): CatalogProduct {
  return {
    id: "p1",
    slug: "oud-kuwait",
    title: "Oud Kuwait",
    price,
    currency,
    imageUrl: null,
    tags: [],
    concentration: null,
    collection: "",
    note: "",
  } as CatalogProduct;
}

describe("the offer line on a shop product card (G205)", () => {
  it("is a line of text under the price, read as written, not a badge on the photo", () => {
    render(
      <CatalogProductCard
        product={product(250, "AED")}
        promotionBadge="Buy 3, 15% off"
        promotionLabel="Any 3 oils, 15% off"
      />,
    );
    const line = screen.getByText("Buy 3, 15% off").closest("[data-card-offer-line]");
    expect(line).toHaveAttribute("title", "Any 3 oils, 15% off");
    expect(line).not.toHaveAttribute("aria-label");
    expect(line?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // After the price, in the card's text block.
    // The price line (the amount itself is one unbreakable unit inside it, UAE-G835).
    const price = screen.getByText(`${aed("250.00")}`).closest("p") as HTMLElement;
    expect(price.compareDocumentPosition(line as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(price.parentElement).toContainElement(line as HTMLElement);
  });

  it("is left off a product waiting for stock", () => {
    render(<CatalogProductCard product={{ ...product(250, "AED"), inStock: false }} promotionBadge="20% off" />);
    expect(screen.queryByText("20% off")).toBeNull();
  });
});

describe("prices in a three-decimal currency", () => {
  it("shows a KWD product card price with all three decimals", () => {
    render(<CatalogProductCard product={product(10.12, "KWD")} />);
    expect(screen.getByText("KWD 10.120")).toBeInTheDocument();
  });

  it("keeps two decimals for an AED product card", () => {
    render(<CatalogProductCard product={product(250, "AED")} />);
    expect(screen.getByText(`${aed("250.00")}`)).toBeInTheDocument();
  });

  it("shows a KWD cart line and its discounted price to the fils", () => {
    const line = { cartItemId: "c1", sku: "OUD", unitPrice: 5.06, quantity: 2, currency: "KWD" };
    const { rerender } = render(<PromoLinePrice snapshot={null} line={line} className="" />);
    expect(screen.getByText("KWD 10.120")).toBeInTheDocument();

    const snapshot = { lineAllocations: [{ ref: "c1", sku: "OUD", amount: "1.005" }] } as PromotionSnapshotV1;
    rerender(<PromoLinePrice snapshot={snapshot} line={line} className="" />);
    expect(screen.getByText("KWD 10.120")).toBeInTheDocument();
    expect(screen.getByText("KWD 9.115")).toBeInTheDocument();
  });
});

describe("a markdown on a Swiss Arabian product card (G450)", () => {
  it("shows the server's was-price struck out and its percentage off", () => {
    render(
      <CatalogProductCard
        product={{ ...product(200, "AED"), markdown: { compareAtPrice: 300, percentOff: 33 } }}
      />,
    );
    const was = screen.getByText(`${aed("300.00")}`);
    expect(was.closest("s")).not.toBeNull();
    expect(screen.getByText("33% off")).toBeInTheDocument();
  });

  it("draws no markdown when the server sent none, even with a compare-at price on the product", () => {
    render(<CatalogProductCard product={{ ...product(200, "AED"), compareAtPrice: 300, markdown: null }} />);
    expect(screen.queryByText(`${aed("300.00")}`)).toBeNull();
    expect(document.querySelector("[data-markdown]")).toBeNull();
  });
});
