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

describe('"Only N left" and product cards', () => {
  it("is never on a card, only on the product page (owner, 2026-12-28)", () => {
    render(<CatalogProductCard product={product({ fewLeft: 2 })} />);
    expect(screen.getByText("Oud Kuwait")).toBeInTheDocument();
    expect(screen.queryByText("Only 2 left")).toBeNull();
  });
});
