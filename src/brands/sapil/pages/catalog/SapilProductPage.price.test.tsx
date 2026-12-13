import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { DisplayPrice } from "@/features/catalog/utils/displayPrice";
import { SapilProductPage } from "./SapilProductPage";

/**
 * D56 (audit AUD-02, proven locally on the D56 branch): the buy box read the automatic discount
 * while the sticky bar on the same page still read the list price ("⃃180 · Add to bag" under
 * "⃃162 was ⃃180"). The page now reads this shopper's price ONCE and hands the same value to both.
 */
const promo = vi.hoisted(() => ({ value: 162 as number | null }));

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", async () => {
  const { productDisplayPrice: rule } = await import("@/features/catalog/utils/displayPrice");
  return { useProductDisplayPrice: (p: { price: number | null; currency?: string | null } | null) => rule(p, promo.value) };
});
const product = { id: "amber", slug: "perfume-amber", title: "Perfume Amber", price: 180, currency: "AED", markdown: null, isSellable: true, inStock: true };
vi.mock("@/features/catalog/hooks/useProductDetailPage", () => ({
  useProductDetailPage: () => ({
    product,
    detail: { id: "amber" },
    slug: "perfume-amber",
    zoneCode: "SAPIL_URD1",
    metafields: [],
    galleryImages: [],
    pdpReviews: [],
    reviewSummary: null,
    showReviewRating: false,
    shippingPromise: null,
    cartLine: undefined,
    prVideo: null,
    description: "",
    markImageFailed: () => undefined,
    moreFromCollection: null,
    related: [],
    youMayAlsoLike: [],
  }),
}));
vi.mock("@/features/markets/hooks/useMarketMerchSettings", () => ({ useMarketMerchSettings: () => ({ delivery: null }) }));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("../../components/product-page/PdpBuyBox", () => ({
  PdpBuyBox: ({ displayPrice, money }: { displayPrice: DisplayPrice | null; money: (n: number) => string }) => (
    <p data-testid="buy-box">{displayPrice ? `${money(displayPrice.now)} was ${displayPrice.was == null ? "-" : money(displayPrice.was)}` : "none"}</p>
  ),
}));
vi.mock("../../components/product-page/StickyBuyBar", () => ({
  StickyBuyBar: ({ price }: { price: string }) => <p data-testid="sticky-bar">{price}</p>,
}));
vi.mock("../../components/product-page/PdpGallery", () => ({ PdpGallery: () => null }));
vi.mock("../../components/product-page/PdpCompanions", () => ({ PdpCompanions: () => null }));
vi.mock("../../components/product-page/PdpRelatedRail", () => ({ PdpRelatedRail: () => null }));
vi.mock("../../components/product-page/PdpRecentlyViewed", () => ({ PdpRecentlyViewed: () => null }));
vi.mock("../../components/product-page/PdpReviews", () => ({ PdpReviews: () => null }));
vi.mock("../../components/product-page/PdpPrVideo", () => ({ PdpPrVideo: () => null }));
vi.mock("../../components/product-page/NotesJourney", () => ({ NotesJourney: () => null }));

describe("Sapil product page: one price for the buy box and the sticky bar (D56)", () => {
  it("both read this shopper's price: 162, was 180", () => {
    promo.value = 162;
    render(<SapilProductPage product={null} slug="perfume-amber" />);
    expect(screen.getByTestId("buy-box").textContent).toMatch(/162.*was.*180/);
    expect(screen.getByTestId("sticky-bar").textContent).toMatch(/162/);
    expect(screen.getByTestId("sticky-bar").textContent).not.toMatch(/180/);
  });

  it("without an offer both read the list price", () => {
    promo.value = null;
    render(<SapilProductPage product={null} slug="perfume-amber" />);
    expect(screen.getByTestId("buy-box").textContent).toMatch(/180\D* was -/);
    expect(screen.getByTestId("sticky-bar").textContent).toMatch(/180/);
  });
});
