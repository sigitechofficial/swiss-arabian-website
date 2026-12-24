import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import type { ProductDetail, ProductSummary } from "../types/product";
import { fetchCollectionProducts, fetchProductBySlug } from "../api/catalog.service";
import { cartLineForProduct, useProductDetailPage } from "./useProductDetailPage";

const insider = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());

vi.mock("@/lib/insider", () => ({ ensureInsiderProductPage: insider }));
vi.mock("@/features/promotions/utils/emptyBagMemory", () => ({ rememberViewedProduct: remember }));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "URD1" }) }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ zoneCode: "URD1", salesChannelCode: "web" }),
}));
vi.mock("@/features/merchandising", () => ({
  MERCH_RAIL_SLUGS: { pdpAlsoLike: "also" },
  useMerchRail: () => [],
}));
vi.mock("@/features/merchandising/utils/browsedCollection", () => ({ useBrowsedCollection: () => null }));
vi.mock("../api/catalog.service", () => ({
  catalogKeys: {
    detail: (slug: string, zone: string) => ["detail", slug, zone],
    collectionProducts: (...args: unknown[]) => ["collection", ...args],
  },
  fetchProductBySlug: vi.fn(),
  fetchCollectionProducts: vi.fn(async () => ({ products: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 1 }, facets: null })),
}));

const detail: ProductDetail = {
  id: "p1",
  slug: "berry-crush",
  title: "Berry Crush",
  price: 63,
  currency: "AED",
  variantId: "v1",
  description: "Product details will appear here soon.",
  imageUrl: "a.webp",
  imageUrls: ["a.webp", "b.webp", "a.webp"],
  collections: [{ name: "Fruity Capsules", slug: "fruity-capsules" }],
  rangeCollection: { name: "Fruity Capsules", slug: "fruity-capsules" },
  pdpMetafields: { top_note: "Strawberry", base_note: "Musk" },
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("cartLineForProduct", () => {
  it("matches by variant, sku or slug", () => {
    const line = { variantId: "SKU1", slug: "x" } as CartLine;
    expect(cartLineForProduct([line], { variantId: "v1", sku: "SKU1", slug: "berry" })).toBe(line);
    expect(cartLineForProduct([line], { variantId: "v2", sku: "", slug: "y" })).toBeUndefined();
  });
});

describe("useProductDetailPage", () => {
  it("prepares the server product and records the view", () => {
    const { result } = renderHook(
      () => useProductDetailPage({ product: detail, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    expect(result.current.product?.title).toBe("Berry Crush");
    // the placeholder text is not a description
    expect(result.current.description).toBeNull();
    expect(result.current.galleryImages).toEqual(["a.webp", "b.webp"]);
    expect(result.current.livePyramid.map((r) => r.level)).toEqual(["Top", "Base"]);
    expect(result.current.moreFromCollection?.slug).toBe("fruity-capsules");
    expect(insider).toHaveBeenCalled();
    expect(remember).toHaveBeenCalledWith("p1");

    act(() => result.current.markImageFailed("a.webp"));
    expect(result.current.galleryImages).toEqual(["b.webp"]);
  });

  it("keeps a product of the row in its place once it is in the bag", async () => {
    const item = (n: number) =>
      ({ id: `r${n}`, slug: `scent-${n}`, title: `Scent ${n}`, price: 50, currency: "AED", variantId: `rv${n}` }) as ProductSummary;
    vi.mocked(fetchCollectionProducts).mockResolvedValueOnce({
      products: [1, 2, 3, 4, 5].map(item),
      pagination: { page: 1, limit: 12, total: 5, totalPages: 1 },
      facets: null,
    } as unknown as Awaited<ReturnType<typeof fetchCollectionProducts>>);
    const { result } = renderHook(
      () => useProductDetailPage({ product: detail, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    const row = () => result.current.related.map((product) => product.slug);
    const four = ["scent-1", "scent-2", "scent-3", "scent-4"];
    await waitFor(() => expect(row()).toEqual(four));
    const before = useCartStore.getState().lines;
    act(() => useCartStore.setState({ lines: [{ variantId: "rv1", slug: "scent-1", quantity: 1 } as CartLine] }));
    expect(row()).toEqual(four);
    act(() => useCartStore.setState({ lines: before }));
  });

  it("reports the server's stock count to Insider and none when the server sent none (UAE-G453)", () => {
    insider.mockClear();
    renderHook(
      () => useProductDetailPage({ product: { ...detail, inStock: true }, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    expect(insider.mock.calls.at(-1)?.[0]?.stock).toBeUndefined();
    insider.mockClear();
    renderHook(
      () =>
        useProductDetailPage({
          product: { ...detail, inStock: true, availableQty: 4 },
          serverZoneCode: "URD1",
          slug: "berry-crush",
        }),
      { wrapper },
    );
    expect(insider.mock.calls.at(-1)?.[0]?.stock).toBe(4);
  });
});

describe("the product page's price and stock are live (UAE-G452)", () => {
  it("shows the backend's current answer for the shopper's own market over the prerendered copy", async () => {
    vi.mocked(fetchProductBySlug).mockResolvedValueOnce({ ...detail, price: 70 } as never);
    const { result } = renderHook(
      () => useProductDetailPage({ product: detail, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    // First paint: the prerendered copy.
    expect(result.current.product?.price).toBe(63);
    await waitFor(() => expect(result.current.product?.price).toBe(70));
    expect(fetchProductBySlug).toHaveBeenCalledWith("berry-crush", "URD1", expect.objectContaining({ zoneCode: "URD1" }));
  });
});

describe("the product's stars follow the server's one rule (UAE-G459)", () => {
  const reviews = (starsVisible: boolean) => ({
    summary: {
      productId: "p1",
      averageRating: 4.5,
      reviewCount: 2,
      ratingBreakdown: { "1": 0, "2": 0, "3": 0, "4": 1, "5": 1 },
      verifiedPurchaseCount: 0,
    },
    items: [],
    total: 2,
    limit: 8,
    offset: 0,
    sort: "useful" as const,
    display: { marketOnly: true, showVerifiedBadge: true, showReplies: true, minReviewsToShowStars: 1 },
    starsVisible,
  });

  it("hides the stars when the server says the product does not show them yet", () => {
    const { result } = renderHook(
      () => useProductDetailPage({ product: { ...detail, reviews: reviews(false) }, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    expect(result.current.showReviewRating).toBe(false);
  });

  it("shows them when the server says so", () => {
    const { result } = renderHook(
      () => useProductDetailPage({ product: { ...detail, reviews: reviews(true) }, serverZoneCode: "URD1", slug: "berry-crush" }),
      { wrapper },
    );
    expect(result.current.showReviewRating).toBe(true);
  });
});
