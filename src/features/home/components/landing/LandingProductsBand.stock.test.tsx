import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render as rtlRender, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "@/features/catalog/types/product";
import { LandingProductsBand } from "./LandingProductsBand";

vi.mock("@/providers/MarketProvider", () => ({
  useMarket: () => ({ marketId: "m1", zoneCode: "KWT" }),
}));
// The heart has its own tests; here only the buy button matters.
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({ WishlistHeartButton: () => null }));
vi.mock("./AddToBagButton", () => ({
  AddToBagButton: () => <button type="button">add-to-bag</button>,
}));
vi.mock("@/features/catalog/components/pdp/StockAlertButton", () => ({
  StockAlertButton: () => <button type="button">notify-me</button>,
}));

function render(ui: ReactElement) {
  return rtlRender(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
  );
}

function product(id: string, extra: Partial<ProductSummary>): ProductSummary {
  return {
    id,
    slug: id,
    title: id.toUpperCase(),
    price: 30,
    currency: "KWD",
    imageUrl: null,
    imageUrls: [],
    ...extra,
  } as unknown as ProductSummary;
}

/**
 * C110 (reported by the user): on the homepage, INCENSE 01 (out of stock in Kuwait) showed no
 * "Add to bag" and no "Notify me" on hover, nothing at all. Homepage cards follow the collection
 * cards: a product that cannot be bought now offers "Notify me".
 */
describe("homepage best sellers: a product that cannot be bought now", () => {
  afterEach(cleanup);

  it("offers Notify me when out of stock, and Add to bag when buyable", () => {
    render(
      <LandingProductsBand
        products={[
          product("incense-01", { inStock: false }),
          product("tobacco-01", { inStock: true }),
        ]}
      />,
    );
    expect(screen.getAllByText("notify-me")).toHaveLength(1);
    expect(screen.getAllByText("add-to-bag")).toHaveLength(1);
  });

  it("offers Notify me when the product is not sold in this market", () => {
    render(
      <LandingProductsBand
        products={[product("soul-of-bali", { isSellable: false })]}
      />,
    );
    expect(screen.getByText("notify-me")).toBeTruthy();
    expect(screen.queryByText("add-to-bag")).toBeNull();
  });
});
