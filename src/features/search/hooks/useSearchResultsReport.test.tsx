import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogSearchSort, ProductListResult } from "@/features/catalog/api/catalog.service";
import { SapilSearchPage } from "@/brands/sapil/pages/catalog/SapilSearchPage";
import { useAuthStore } from "@/stores/useAuthStore";
import { SearchPageView } from "../components/SearchPageView";

/**
 * The search reports of both brands' results pages, with the real search hook: only the server's
 * answers are given here, so what stays on screen between two searches is as in the shop.
 */
const h = vi.hoisted(() => ({ search: vi.fn(), viewed: vi.fn(), clicked: vi.fn(), offered: vi.fn(), saveWish: vi.fn(), adTerms: [] as Array<string | null> }));

vi.mock("@/features/catalog/api/catalog.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/catalog/api/catalog.service")>()),
  fetchCatalogSearch: h.search,
}));
vi.mock("../api/searchWishes.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/searchWishes.service")>()),
  getSearchWishesOffered: h.offered,
  saveSearchWish: h.saveWish,
}));
vi.mock("@/lib/analytics/siteEvents", () => ({ trackSearchResultsViewed: h.viewed, trackSearchResultClicked: h.clicked }));
vi.mock("@/lib/analytics/useAdEvents", () => ({ useAdSearch: (term: string | null) => void h.adTerms.push(term) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/search", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
const market = vi.hoisted(() => ({ zoneCode: "UAE", salesChannelCode: "WEB" }));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({ useSelectedCatalogMarket: () => market }));
vi.mock("./useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("./useSearchShortcuts", () => ({ useSearchShortcuts: () => [] }));
// Swiss Arabian's page.
vi.mock("@/lib/i18n/useShopCopy", async () => {
  const { englishTranslator } = await vi.importActual<typeof import("@/lib/i18n/messages")>("@/lib/i18n/messages");
  return { useShopCopy: () => englishTranslator };
});
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children }: { href: string; children?: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({ useCardOffers: () => () => ({}) }));
vi.mock("@/features/wishlist/components/WishlistStatusScope", () => ({
  WishlistStatusScope: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));
vi.mock("@/features/catalog/components/catalog/CatalogProductCard", () => ({
  CatalogProductCard: ({ product }: { product: { slug: string } }) => (
    <li>
      <a href={`/products/${product.slug}`} onClick={(event) => event.preventDefault()}>{product.slug}</a>
    </li>
  ),
}));
vi.mock("@/features/catalog/utils/toCatalogProduct", () => ({ toCatalogProducts: (list: unknown[]) => list }));
vi.mock("@/features/catalog/components/CatalogInfiniteSentinel", () => ({
  CatalogInfiniteSentinel: ({ onVisible }: { onVisible: () => void }) => <button onClick={onVisible}>more</button>,
}));
// Sapil's page.
vi.mock("@/brands/sapil/components/catalog/ProductGrid", () => ({
  ProductGrid: ({ products }: { products: { id: string; slug: string }[] }) => (
    <>
      {products.map((product) => (
        <a key={product.id} href={`/products/${product.slug}`} onClick={(event) => event.preventDefault()}>{product.slug}</a>
      ))}
    </>
  ),
  GridMessage: () => null,
}));
vi.mock("@/brands/sapil/components/catalog/InfiniteMore", () => ({
  InfiniteMore: ({ onLoadMore }: { onLoadMore: () => void }) => <button onClick={onLoadMore}>more</button>,
}));
vi.mock("@/brands/sapil/components/catalog/ListingToolbar", () => ({ ListingToolbar: () => null }));

type Asked = { q: string; page: number; sort: CatalogSearchSort };
let open: Array<{ asked: Asked; resolve: (value: ProductListResult) => void; reject: (error: Error) => void }> = [];

const page = (asked: Asked, total: number, totalPages = 1) =>
  ({
    products: total ? [{ id: `${asked.q}-${asked.page}`, slug: `${asked.q}-${asked.page}`, title: asked.q }] : [],
    pagination: { page: asked.page, limit: 20, total, totalPages },
    search: null,
  }) as unknown as ProductListResult;

/** The server answers the open request for `q`. */
async function answer(q: string, total: number, totalPages = 1) {
  await waitFor(() => expect(open.some((request) => request.asked.q === q)).toBe(true));
  const request = open.find((candidate) => candidate.asked.q === q)!;
  open = open.filter((candidate) => candidate !== request);
  await act(async () => {
    request.resolve(page(request.asked, total, totalPages));
    await shown();
  });
  // A busy computer needs longer than one timer turn: go on only once the page shows this answer.
  await waitFor(() => {
    const names = screen.queryAllByRole("link").map((link) => link.textContent ?? "").filter((name) => /^\w+-\d+$/.test(name));
    if (total) expect(names).toContain(`${q}-${request.asked.page}`);
    else expect(names).toEqual([]);
  });
}

/** React Query tells the page on the next timer turn. */
const shown = () => new Promise((resolve) => setTimeout(resolve, 5));

const reports = () => h.viewed.mock.calls.map(([, words, count]) => [words, count]);

beforeEach(() => {
  open = [];
  h.adTerms.length = 0;
  h.viewed.mockReset();
  h.clicked.mockReset();
  h.search.mockReset();
  h.offered.mockReset().mockResolvedValue({ offered: false });
  h.saveWish.mockReset();
  h.search.mockImplementation(
    (_zone: string, asked: Asked) => new Promise((resolve, reject) => open.push({ asked, resolve, reject })),
  );
});
afterEach(() => vi.restoreAllMocks());

describe.each([
  ["Swiss Arabian", SearchPageView],
  ["Sapil", SapilSearchPage],
])("search reports, %s", (_brand, Page) => {
  function show(query: string) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 120_000 } } });
    const tree = (q: string, sort?: CatalogSearchSort) => (
      <QueryClientProvider client={client}>
        <Page query={q} sort={sort} />
      </QueryClientProvider>
    );
    const view = render(tree(query));
    return { search: (q: string, sort?: CatalogSearchSort) => view.rerender(tree(q, sort)) };
  }

  it("a second search on the page reports its own count, not the previous search's", async () => {
    const view = show("oud");
    await answer("oud", 46);
    expect(reports()).toEqual([["oud", 46]]);
    view.search("zzqx");
    // The products of "oud" are still on screen: nothing is known about "zzqx" yet.
    expect(reports()).toEqual([["oud", 46]]);
    expect(h.adTerms.at(-1)).toBeNull();
    await answer("zzqx", 0);
    expect(reports()).toEqual([["oud", 46], ["zzqx", 0]]);
    expect(h.adTerms.at(-1)).toBe("zzqx");
  });

  it("asks whether we can tell the shopper later only when a search found nothing", async () => {
    const view = show("oud");
    await answer("oud", 46);
    view.search("zzqx");
    expect(h.offered).not.toHaveBeenCalled();
    await answer("zzqx", 0);
    expect(h.offered).toHaveBeenCalledTimes(1);
  });

  it("searches again when the shop has it by now, and the keyboard's focus stays on the page", async () => {
    useAuthStore.setState({ bootstrapped: true, isAuthenticated: true });
    h.offered.mockResolvedValue({ offered: true });
    h.saveWish.mockResolvedValue({ status: "HAS_RESULTS" });
    show("zzqx");
    await answer("zzqx", 0);
    fireEvent.click(await screen.findByRole("button", { name: "Tell me when you have it" }));
    await answer("zzqx", 3);
    expect(screen.getByRole("link", { name: "zzqx-1" })).toBeInTheDocument();
    expect(screen.queryByTestId("search-wish")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it("a click while the next search is on its way belongs to the search whose products are shown", async () => {
    const view = show("oud");
    await answer("oud", 46);
    view.search("rose");
    fireEvent.click(screen.getByRole("link", { name: "oud-1" }));
    expect(h.clicked).toHaveBeenCalledWith(h.viewed.mock.calls[0][0], expect.objectContaining({ id: "oud-1" }), 1);
    await answer("rose", 5);
    fireEvent.click(screen.getByRole("link", { name: "rose-1" }));
    expect(h.clicked).toHaveBeenLastCalledWith(h.viewed.mock.calls[1][0], expect.objectContaining({ id: "rose-1" }), 1);
  });

  it("one report per search: not again for the next page or another sort order", async () => {
    const view = show("oud");
    await answer("oud", 46, 3);
    fireEvent.click(screen.getByRole("button", { name: "more" }));
    // Loading more keeps the answer: the ad search does not go off and on again.
    expect(h.adTerms.at(-1)).toBe("oud");
    await answer("oud", 46, 3);
    view.search("oud", "price_asc");
    await answer("oud", 46, 3);
    expect(reports()).toEqual([["oud", 46]]);
  });

  it("the sort changed before the answer came: one report, with the answer shown", async () => {
    const view = show("oud");
    await answer("oud", 46);
    view.search("rose");
    view.search("rose", "price_asc");
    expect(reports()).toEqual([["oud", 46]]);
    await waitFor(() => expect(open.some(({ asked }) => asked.sort === "price_asc")).toBe(true));
    open = open.filter(({ asked }) => asked.sort === "price_asc");
    await answer("rose", 5);
    expect(reports()).toEqual([["oud", 46], ["rose", 5]]);
  });

  it("going back to an earlier search reports it again with its own count", async () => {
    const view = show("oud");
    await answer("oud", 46);
    view.search("rose");
    await answer("rose", 5);
    view.search("oud");
    await waitFor(() => expect(reports()).toEqual([["oud", 46], ["rose", 5], ["oud", 46]]));
  });

  it("offline, the previous products stay on screen but are never reported for the new words", async () => {
    const view = show("oud");
    await answer("oud", 46);
    const { onlineManager } = await import("@tanstack/react-query");
    try {
      act(() => onlineManager.setOnline(false));
      view.search("rose");
      await act(async () => void (await shown()));
      expect(reports()).toEqual([["oud", 46]]);
    } finally {
      act(() => onlineManager.setOnline(true));
    }
    await answer("rose", 5);
    expect(reports()).toEqual([["oud", 46], ["rose", 5]]);
  });

  it("a search that failed is not reported", async () => {
    show("oud");
    await waitFor(() => expect(open).toHaveLength(1));
    await act(async () => {
      open[0].reject(new Error("down"));
      await shown();
    });
    expect(h.viewed).not.toHaveBeenCalled();
    expect(h.adTerms.at(-1)).toBeNull();
  });
});
