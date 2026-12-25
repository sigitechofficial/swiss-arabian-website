import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import { MissThisRow } from "./CheckoutExtras";

const promo = vi.hoisted(() => ({ byId: {} as Record<string, number> }));

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", async () => {
  const { productDisplayPrice: rule } = await import("@/features/catalog/utils/displayPrice");
  type P = { id?: string | null; price: number | null; currency?: string | null };
  return { useProductDisplayPrice: (p: P | null) => rule(p, p?.id ? promo.byId[p.id] : null) };
});
vi.mock("@/lib/analytics/useRecommendationTracking", () => ({
  useRecommendationTracking: () => ({ ref: () => undefined, onClickCapture: () => undefined }),
}));
vi.mock("../commerce/shared", () => ({ useSapilMoney: () => (n: number, c: string) => `${c} ${n}` }));

const product = (over: Partial<CatalogProduct>): CatalogProduct =>
  ({
    id: "p-amber",
    variantId: "v-amber",
    sku: "QA-SP-EDP-1",
    slug: "perfume-amber",
    title: "Perfume Amber",
    price: 180,
    currency: "AED",
    markdown: null,
    isSellable: true,
    imageUrl: null,
    ...over,
  }) as CatalogProduct;

const priceOf = (title: string) => screen.getByText(title).parentElement!.querySelector("[data-display-price]");

describe("Sapil checkout 'Don't miss this' prices (D56)", () => {
  beforeEach(() => {
    promo.byId = {};
  });

  it("shows this shopper's price with the price before it struck", () => {
    promo.byId = { "p-amber": 162 };
    render(<MissThisRow products={[product({}), product({ id: "p-oud", sku: "OUD", title: "Oud", price: 90 })]} canAdd={() => true} onAdd={() => undefined} />);
    expect(priceOf("Perfume Amber")?.firstChild?.textContent).toBe("AED 162");
    expect(priceOf("Perfume Amber")?.querySelector("s")?.textContent).toBe("was AED 180");
    expect(priceOf("Oud")?.textContent).toBe("AED 90");
    expect(priceOf("Oud")?.querySelector("s")).toBeNull();
  });

  it("strikes the compare-at price when the product is also marked down", () => {
    promo.byId = { "p-amber": 150 };
    render(<MissThisRow products={[product({ markdown: { compareAtPrice: 220, percentOff: 18 } })]} canAdd={() => true} onAdd={() => undefined} />);
    expect(priceOf("Perfume Amber")?.querySelector("s")?.textContent).toBe("was AED 220");
  });

  it("a market's own row is named by its own title", () => {
    render(<MissThisRow title="Complete your home" products={[product({})]} canAdd={() => true} onAdd={() => undefined} />);
    expect(screen.getByRole("region", { name: "Complete your home" })).toBeTruthy();
  });

  it("a product with no price shows none (never 0.00)", () => {
    render(<MissThisRow products={[product({ price: null })]} canAdd={() => false} onAdd={() => undefined} />);
    expect(priceOf("Perfume Amber")).toBeNull();
  });
});
