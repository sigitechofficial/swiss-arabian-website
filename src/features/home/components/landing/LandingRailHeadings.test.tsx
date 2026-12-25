import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));
vi.mock("../../hooks/useHomeCollectionProducts", () => ({
  useHomeCollectionProducts: () => ({ products: [], pending: false, live: true }),
}));
vi.mock("@/features/catalog/hooks/useLoadedImages", () => ({
  useLoadedImages: () => new Set<string>(),
}));
vi.mock("@/features/wishlist/components/WishlistStatusScope", () => ({
  WishlistStatusScope: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/wishlist/components/WishlistHeartButton", () => ({ WishlistHeartButton: () => null }));
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({ useCardOffers: () => () => ({}) }));
vi.mock("./AddToBagButton", () => ({ AddToBagButton: () => null }));
vi.mock("@/features/catalog/components/ProductCardTags", () => ({ ProductCardTags: () => null }));
vi.mock("@/components/ui/MediaImage", () => ({ MediaImage: () => null }));

import { LandingProductsBand } from "./LandingProductsBand";
import { LandingTrending } from "./LandingTrending";
import type { ProductSummary } from "@/features/catalog/types/product";

// Prices by the real display rule, without a discovery request (D56: each price asks for itself).
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

const product = { id: "p1", slug: "oud", title: "Oud", price: 10, currency: "AED" } as unknown as ProductSummary;

/** UAE-G212: rail titles are headings, and two rails on one page never share an id. */
describe("homepage rail titles", () => {
  it("two product rails are two level-2 headings, each naming its own section", () => {
    render(
      <>
        <LandingProductsBand products={[product]} title="NEW LAUNCHES" viewAllHref="/collections/new" />
        <LandingProductsBand products={[product]} title="BEST SELLERS" viewAllHref="/collections/best" />
        <LandingTrending products={[product]} title="TRENDING" viewAllHref="/collections/trending" />
      </>,
    );
    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual(["New Launches", "Best Sellers", "Trending"]);
    const ids = headings.map((h) => h.id);
    expect(new Set(ids).size).toBe(3);
    for (const heading of headings) {
      expect(screen.getByRole("region", { name: heading.textContent! })).toBeInTheDocument();
    }
  });
});
