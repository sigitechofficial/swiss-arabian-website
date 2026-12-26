import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseShopReviewPage, parseShopReviewSummary } from "@/features/catalog/utils/pdpReviews";
import { ShopReviewsPageView } from "./ShopReviewsPageView";

const fetchShopReviews = vi.hoisted(() => vi.fn());
vi.mock("@/features/catalog/api/reviews.service", () => ({ fetchShopReviews }));
vi.mock("next/navigation", async (orig) => ({
  ...(await orig<typeof import("next/navigation")>()),
  usePathname: () => "/reviews",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ zoneCode: "UAE" }),
}));
afterEach(cleanup);

const row = (id: string, product: object) => ({ reviewId: id, rating: 5, body: `Words ${id}`, displayName: "Amal K.", product });
const summary = (reviewCount: number) =>
  parseShopReviewSummary({ averageRating: 4.6, reviewCount, ratingBreakdown: { "5": reviewCount }, sort: "newest" });
const show = (count: number, items: object[]) =>
  render(<ShopReviewsPageView reviews={{ ...summary(count), ...parseShopReviewPage({ items, total: count }) }} />);

describe("the all-reviews page", () => {
  it("links each review to its product; one with no page here is only named", () => {
    show(2, [
      row("a", { name: "Shaghaf Oud", slug: "shaghaf-oud", image: null }),
      row("b", { name: "Old Oud", slug: null, image: null }),
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Customer reviews");
    expect(screen.getByRole("link", { name: "Shaghaf Oud" }).getAttribute("href")).toContain("/products/shaghaf-oud");
    expect(screen.queryByRole("link", { name: "Old Oud" })).toBeNull();
    expect(screen.getByText("Old Oud")).toBeTruthy();
    // There is no single product to write about.
    expect(screen.queryByRole("button", { name: "Write a review" })).toBeNull();
  });

  it("reads the next page in the market's own order", async () => {
    fetchShopReviews.mockResolvedValue({ items: [], total: 30 });
    show(30, Array.from({ length: 24 }, (_, i) => row(String(i), {})));
    expect(screen.getAllByRole("article")).toHaveLength(12);
    fireEvent.click(screen.getByRole("button", { name: "View more reviews" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(24));
    fireEvent.click(screen.getByRole("button", { name: "View more reviews" }));
    await waitFor(() =>
      expect(fetchShopReviews).toHaveBeenCalledWith(expect.objectContaining({ sort: "newest", offset: 24 }), { zoneCode: "UAE" }),
    );
  });

  it("says so when there is no review yet", () => {
    show(0, []);
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByText("No reviews yet.")).toBeTruthy();
  });
});
