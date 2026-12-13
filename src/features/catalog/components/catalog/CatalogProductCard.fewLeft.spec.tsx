import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/features/home/components/landing/AddToBagButton", () => ({ AddToBagButton: () => null }));
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({ WishlistHeartButton: () => null }));
vi.mock("../pdp/StockAlertButton", () => ({ StockAlertButton: () => null }));
vi.mock("../ProductCardTags", () => ({ ProductCardTags: () => null }));

import type { CatalogProduct } from "../../constants/catalogProducts";
import { CatalogProductCard } from "./CatalogProductCard";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

function product(extra: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: "p1",
    slug: "oud-kuwait",
    title: "Oud Kuwait",
    price: 250,
    currency: "AED",
    imageUrl: null,
    tags: [],
    concentration: null,
    collection: "",
    note: "",
    ...extra,
  } as CatalogProduct;
}

describe('"Only N left" on a product card (UAE-G103)', () => {
  it("shows the backend's count", () => {
    render(<CatalogProductCard product={product({ fewLeft: 2 })} />);
    expect(screen.getByText("Only 2 left")).toBeInTheDocument();
  });

  it("shows nothing without a count, or when the product cannot be bought", () => {
    const { rerender, container } = render(<CatalogProductCard product={product({})} />);
    expect(container.querySelector("[data-few-left]")).toBeNull();
    rerender(<CatalogProductCard product={product({ fewLeft: 2, inStock: false })} />);
    expect(container.querySelector("[data-few-left]")).toBeNull();
  });
});
