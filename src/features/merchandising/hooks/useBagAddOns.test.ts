import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  lines: [{ productId: "bag-1", slug: "bag-one", variantId: "v-bag" }] as Array<Record<string, string>>,
  quick: { ids: [] as string[], shownIds: new Set<string>(), shownIdList: [] as string[], settled: true },
  market: undefined as { showOnBag: boolean; showAtCheckout: boolean } | undefined,
  query: { enabled: null as boolean | null, data: undefined as unknown, isFetching: false },
}));

vi.mock("@/stores/useUiStore", () => ({
  useUiStore: (pick: (x: unknown) => unknown) =>
    pick({ catalogContext: { zoneCode: "URD1", currencyCode: "AED", languageCode: "ar" } }),
}));
vi.mock("@/stores/useCartStore", () => ({
  useCartStore: (pick: (x: unknown) => unknown) => pick({ lines: s.lines, subtotal: () => 300 }),
}));
vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: null }),
}));
vi.mock("@/features/markets/hooks/useStorefrontMarkets", () => ({
  useStorefrontMarkets: () => ({ data: { markets: [{ zoneCode: "URD1", bagAddOns: s.market }] } }),
}));
vi.mock("./useQuickAddPicks", () => ({ useQuickAddPicks: () => s.quick }));
vi.mock("@/lib/api/queryHooks", () => ({
  useApiQuery: (_key: unknown, _fn: unknown, opts: { enabled: boolean }) => {
    s.query.enabled = opts.enabled;
    return { data: opts.enabled ? s.query.data : undefined, isFetching: s.query.isFetching };
  },
}));
vi.mock("../utils/merchCardToSummary", () => ({
  merchCardToSummary: (card: { productId: string; slug: string }) => ({ id: card.productId, slug: card.slug, isSellable: true }),
}));
vi.mock("@/features/catalog/utils/toCatalogProduct", () => ({
  toCatalogProduct: (summary: { id: string; slug: string }) => ({ ...summary }),
}));

import { useBagAddOnsState } from "./useBagAddOns";

const card = (productId: string) => ({ productId, slug: productId, sku: null, variantId: null, railSource: "addon" });

beforeEach(() => {
  s.market = undefined;
  s.quick = { ids: [], shownIds: new Set(), shownIdList: [], settled: true };
  s.query = { enabled: null, data: undefined, isFetching: false };
});

describe("useBagAddOnsState (QA-70)", () => {
  it("bag page: waits for the offer picks before the first request and keeps the rail's place", () => {
    s.quick.settled = false;
    const { result } = renderHook(() => useBagAddOnsState({ placement: "bag", excludeQuickAdd: true }));
    expect(s.query.enabled).toBe(false);
    expect(result.current.loading).toBe(true);
  });

  it("bag page: never shows a product the quick-add list shows, nor a bag product", () => {
    s.quick = { ids: ["q1"], shownIds: new Set(["q1", "q2"]), shownIdList: ["q1", "q2"], settled: true };
    s.query.data = { context: { currencyCode: "AED" }, products: [card("q1"), card("p1"), card("q2"), card("bag-1")] };
    const { result } = renderHook(() => useBagAddOnsState({ placement: "bag", excludeQuickAdd: true }));
    expect(result.current.products.map((p) => p.id)).toEqual(["p1"]);
    expect(result.current.loading).toBe(false);
  });

  it("checkout: no quick-add list there, so the rail keeps every card and does not wait", () => {
    s.quick = { ids: ["q1"], shownIds: new Set(["q1"]), shownIdList: ["q1"], settled: false };
    s.query.data = { context: { currencyCode: "AED" }, products: [card("q1"), card("p1")] };
    const { result } = renderHook(() => useBagAddOnsState({ placement: "checkout" }));
    expect(s.query.enabled).toBe(true);
    expect(result.current.products.map((p) => p.id)).toEqual(["q1", "p1"]);
  });

  it("gives the market's own rows, without the bag's products, and leaves an empty one out", () => {
    s.query.data = {
      context: { currencyCode: "AED" },
      products: [],
      sections: [
        { id: "home", title: "Complete your home", products: [card("h1"), card("bag-1")] },
        { id: "gone", title: "Gone", products: [card("bag-1")] },
      ],
    };
    const { result } = renderHook(() => useBagAddOnsState({ placement: "checkout" }));
    expect(result.current.products).toEqual([]);
    expect(result.current.sections.map((row) => [row.title, row.products.map((p) => p.id)])).toEqual([["Complete your home", ["h1"]]]);
  });

  it("keeps no place for the rail on a page the market switched off, and still keeps it on the other", () => {
    s.market = { showOnBag: true, showAtCheckout: false };
    s.query.isFetching = true;
    const checkout = renderHook(() => useBagAddOnsState({ placement: "checkout" }));
    expect(checkout.result.current).toEqual({ products: [], sections: [], loading: false });
    // Still asked: the rail's own answer decides, the market list may be a few minutes old.
    expect(s.query.enabled).toBe(true);
    const bag = renderHook(() => useBagAddOnsState({ placement: "bag" }));
    expect(bag.result.current.loading).toBe(true);
  });
});
