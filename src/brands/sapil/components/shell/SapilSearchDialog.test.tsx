import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUiStore } from "@/stores/useUiStore";
import { productDisplayPrice } from "@/features/catalog/utils/displayPrice";
import { SapilSearchDialog } from "./SapilSearchDialog";
import type { MenuItem } from "./shellData";

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/~UAE", useRouter: () => ({ push }) }));
vi.mock("@/lib/brand", async (orig) => {
  const actual = await orig<typeof import("@/lib/brand")>();
  const { sapil } = await import("@/lib/brand/brands/sapil");
  return { ...actual, getBrand: () => ({ ...sapil, integrations: {} }) };
});
const newest = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => newest.list }));

/** What the shared catalog search answers (the hook the Swiss Arabian overlay and the search page use too). */
const answer = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
}));
// The search sheet reads the server's suggestions (SEARCH-ENT): the same answer, as the suggest hook gives it.
vi.mock("@/features/search/hooks/useSearchSuggest", () => ({
  useSearchSuggest: (q: string) => {
    const state = answer.state as { query?: string; products?: unknown[]; total?: number; isSearching?: boolean; isSettled?: boolean; isError?: boolean; completions?: unknown[]; named?: unknown[]; explore?: unknown[] };
    const typed = q.trim().length >= 2;
    return {
      data:
        typed && state.products
          ? {
              query: state.query ?? q.trim(),
              products: state.products,
              total: state.total ?? state.products.length,
              completions: state.completions ?? [],
              reading: { query: q, correctedQuery: null, relaxed: false, unmatchedWords: [], named: state.named ?? [], explore: state.explore ?? [] },
            }
          : null,
      isSearching: typed && Boolean(state.isSearching),
      isSettled: typed && Boolean(state.isSettled),
      isError: typed && Boolean(state.isError),
    };
  },
}));
const tracked = vi.hoisted(() => ({ viewed: vi.fn(), clicked: vi.fn() }));
vi.mock("@/lib/analytics/siteEvents", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics/siteEvents")>()),
  trackSearchResultsViewed: tracked.viewed,
  trackSearchResultClicked: tracked.clicked,
}));
// Prices without the shopper's discount query (no query client here): the list price, as a card shows it.
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => ({
  useProductDisplayPrice: (product: { price: number; currency: string }) => productDisplayPrice(product, null),
  useProductOffer: () => null,
}));

function settled(products: unknown[], total = products.length) {
  return {
    products,
    total,
    totalPages: 1,
    tooShort: false,
    isPreview: false,
    isLoading: false,
    isFetching: false,
    isSearching: false,
    isSettled: true,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: () => {},
    isError: false,
    refetch: () => {},
  };
}

const oud = [
  { id: "p1", slug: "royale-oud", title: "Royale Oud", price: 53, currency: "AED", formatLabel: "EDP - 100ML", targetGender: "UNISEX" },
  { id: "p2", slug: "oud-al-lail", title: "Oud Al Lail", price: 28, currency: "AED" },
];

const chips = [
  { id: "a", label: "The Scent Society", href: "/collections/the-scent-society", color: "peach" as const },
  { id: "b", label: "Zeyn", href: "/collections/zeyn", color: "sky" as const },
  { id: "s", label: "Under ⃃99", href: "/products?under=99", color: "sand" as const, sale: true },
];
const menu: MenuItem[] = [
  {
    id: "m1",
    label: "Collections",
    href: "/collections",
    options: [
      { id: "o1", label: "Oudelicious", href: "/collections/oudelicious" },
      { id: "o2", label: "Royale Oud", href: "/collections/royale" },
      { id: "o3", label: "Cloud Nine", href: "/collections/cloud-nine" },
    ],
    columns: [],
  },
];

function typeQuery(value: string) {
  fireEvent.change(screen.getByRole("combobox", { name: "Search" }), { target: { value } });
}

beforeEach(() => {
  window.localStorage.clear();
  newest.list = [];
  push.mockClear();
  answer.state = settled([]);
  useUiStore.getState().setSearchOpen(true);
});
afterEach(() => {
  cleanup();
  act(() => useUiStore.getState().setSearchOpen(false));
});

describe("Sapil search: an empty field is a place to start (owner 2026-12-13)", () => {
  it("offers the market's quick links as pastel chips, the sale chip outlined", () => {
    render(<SapilSearchDialog quickLinks={chips} />);
    const popular = screen.getByRole("region", { name: "Popular right now" });
    expect(within(popular).getByRole("link", { name: "Zeyn" })).toHaveAttribute("href", expect.stringContaining("/collections/zeyn"));
    expect(within(popular).getByRole("link", { name: "The Scent Society" }).getAttribute("style")).toContain("var(--sapil-p-peach)");
    expect(within(popular).getByRole("link", { name: "Under ⃃99" }).getAttribute("style")).toBeNull();
  });

  it("adds the menu's collections to the quick links, each place once", () => {
    render(<SapilSearchDialog quickLinks={chips} menu={menu} />);
    const popular = screen.getByRole("region", { name: "Popular right now" });
    expect(within(popular).getAllByRole("link").map((a) => a.textContent)).toEqual([
      "The Scent Society",
      "Zeyn",
      "Under ⃃99",
      "Collections",
      "Oudelicious",
      "Royale Oud",
      "Cloud Nine",
    ]);
  });

  it("lists recent searches, one opens its results, and Clear forgets them", () => {
    window.localStorage.setItem("sa-recent-searches", JSON.stringify(["oud", "vanilla"]));
    render(<SapilSearchDialog quickLinks={chips} />);
    const recent = screen.getByRole("region", { name: "Recent searches" });
    expect(within(recent).getAllByRole("button", { name: /oud|vanilla/ })).toHaveLength(2);
    fireEvent.click(within(recent).getByRole("button", { name: /vanilla/ }));
    expect(push).toHaveBeenCalledWith(expect.stringContaining("q=vanilla"));
  });

  it("Clear empties the recent searches", () => {
    window.localStorage.setItem("sa-recent-searches", JSON.stringify(["oud"]));
    render(<SapilSearchDialog />);
    fireEvent.click(within(screen.getByRole("region", { name: "Recent searches" })).getByRole("button", { name: "Clear" }));
    expect(screen.queryByRole("region", { name: "Recent searches" })).toBeNull();
    expect(window.localStorage.getItem("sa-recent-searches")).toBeNull();
  });

  it("shows the brand's own New in collection, with See all to it (never another brand's slug)", () => {
    newest.list = [
      { id: "1", slug: "rave", title: "Rave for Her", price: 40, currency: "AED" },
      { id: "2", slug: "berry", title: "Berry Crush", price: 63, currency: "AED" },
    ];
    render(<SapilSearchDialog quickLinks={chips} />);
    const fresh = screen.getByRole("region", { name: "New in" });
    expect(within(fresh).getByText("Rave for Her")).toBeInTheDocument();
    expect(within(fresh).getByRole("link", { name: "See all" })).toHaveAttribute("href", expect.stringContaining("/collections/new-arrivals"));
  });

  it("a market with no quick links and nothing new still gives the hint, nothing empty", () => {
    render(<SapilSearchDialog />);
    expect(screen.queryByRole("region", { name: "Popular right now" })).toBeNull();
    expect(screen.queryByRole("region", { name: "New in" })).toBeNull();
    expect(screen.getByText(/Type a name, a note or a collection/)).toBeInTheDocument();
  });
});

describe("Sapil search: typing (owner 2026-12-30, as capable as Swiss Arabian's)", () => {
  it("shows live results with their facts and price, and See all opens every result", () => {
    answer.state = settled(oud, 9);
    render(<SapilSearchDialog />);
    typeQuery("oud");
    const list = screen.getByRole("listbox", { name: "Products" });
    const options = within(list).getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("Royale Oud");
    expect(options[0]).toHaveTextContent(/EDP.*Unisex.*100/i);
    expect(options[0]).toHaveAttribute("href", expect.stringContaining("/products/royale-oud"));
    expect(screen.getByRole("status")).toHaveTextContent("9 results");
    fireEvent.click(screen.getByRole("button", { name: "See all 9 results" }));
    expect(push).toHaveBeenCalledWith(expect.stringContaining("/search?q=oud"));
    expect(JSON.parse(window.localStorage.getItem("sa-recent-searches") ?? "[]")).toEqual(["oud"]);
  });

  it("arrows pick a result (combobox), Enter opens it and remembers the search", () => {
    answer.state = settled(oud);
    render(<SapilSearchDialog />);
    typeQuery("oud");
    const input = screen.getByRole("combobox", { name: "Search" });
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", "sapil-search-hit-p2");
    expect(screen.getByRole("option", { name: /Oud Al Lail/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute("aria-activedescendant", "sapil-search-hit-p1");
    fireEvent.submit(input.closest("form")!);
    expect(push).toHaveBeenCalledWith(expect.stringContaining("/products/royale-oud"));
    expect(JSON.parse(window.localStorage.getItem("sa-recent-searches") ?? "[]")).toEqual(["oud"]);
  });

  it("a click on a result goes through the search (remembered), not past it", () => {
    answer.state = settled(oud);
    render(<SapilSearchDialog />);
    typeQuery("oud");
    fireEvent.click(screen.getByRole("option", { name: /Oud Al Lail/ }));
    expect(push).toHaveBeenCalledWith(expect.stringContaining("/products/oud-al-lail"));
    expect(JSON.parse(window.localStorage.getItem("sa-recent-searches") ?? "[]")).toEqual(["oud"]);
    expect(useUiStore.getState().searchOpen).toBe(false);
  });

  it("a place picked before the next answer came reports the answer on screen; with none, nothing", () => {
    tracked.viewed.mockReset();
    const pickPlace = () => {
      const link = within(screen.getByRole("region", { name: "Shop by" })).getAllByRole("link")[0];
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link);
    };
    answer.state = { ...settled(oud, 9), query: "ou", isSearching: true, isSettled: false };
    render(<SapilSearchDialog quickLinks={chips} menu={menu} />);
    typeQuery("oud");
    pickPlace();
    expect(tracked.viewed).toHaveBeenCalledExactlyOnceWith(expect.any(String), "ou", 9);
    // Still searching for the first words: their number is not known, and it is not 0.
    act(() => useUiStore.getState().setSearchOpen(true));
    answer.state = { isSearching: true };
    typeQuery("oud");
    pickPlace();
    expect(tracked.viewed).toHaveBeenCalledTimes(1);
  });

  it("while the answer for what is typed is on its way it says so, never 'nothing found' (UAE-G830)", () => {
    answer.state = { ...settled([]), isSearching: true, isSettled: false, isFetching: true };
    render(<SapilSearchDialog />);
    typeQuery("vanila");
    expect(screen.getByRole("status")).toHaveTextContent("Searching…");
    expect(screen.queryByText(/Nothing found/)).toBeNull();
  });

  it("nothing found: says so and keeps the places to start from", () => {
    answer.state = settled([]);
    render(<SapilSearchDialog quickLinks={chips} />);
    typeQuery("zzqx");
    expect(screen.getByRole("status")).toHaveTextContent("Nothing found for “zzqx”");
    expect(screen.getByRole("region", { name: "Popular right now" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /See all/ })).toBeNull();
  });

  it("the search could not be done: says so, not 'nothing found'", () => {
    answer.state = { ...settled([]), isSettled: false, isError: true };
    render(<SapilSearchDialog />);
    typeQuery("oud");
    expect(screen.getByRole("status")).toHaveTextContent("We couldn’t search right now");
  });

  it("names the shop's collections that match the words typed", () => {
    answer.state = settled(oud);
    render(<SapilSearchDialog quickLinks={chips} menu={menu} />);
    typeQuery("oud");
    const places = screen.getByRole("region", { name: "Shop by" });
    expect(within(places).getAllByRole("link").map((a) => a.textContent)).toEqual(["Oudelicious", "Royale Oud"]);
  });

  it("offers the server's completions and the collections, families and notes the words name, first (SEARCH-ENT)", () => {
    answer.state = {
      ...settled(oud),
      completions: [{ query: "oud royale", count: 2 }],
      named: [
        { kind: "family", key: "woody", label: "Woody", productCount: 9, filterCode: null },
        { kind: "collection", key: "oudelicious", label: "Oudelicious", productCount: 4, filterCode: null },
      ],
    };
    render(<SapilSearchDialog quickLinks={chips} menu={menu} />);
    typeQuery("oud");
    const places = screen.getByRole("region", { name: "Shop by" });
    // One row after the products (owner 2026-12-31): the server's places first (a family before a
    // collection), then the menu's matching places; each place once, the name only.
    expect(within(places).getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Woody", "/~UAE/products?fragranceFamily=woody"],
      ["Oudelicious", "/~UAE/collections/oudelicious"],
      ["Royale Oud", "/~UAE/collections/royale"],
    ]);
    const products = screen.getByRole("listbox", { name: "Products" });
    expect(products.compareDocumentPosition(places) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const completion = screen.getAllByRole("button").find((button) => button.textContent === "oud royale");
    fireEvent.click(completion as HTMLElement);
    expect(push).toHaveBeenCalledWith("/~UAE/search?q=oud%20royale");
  });

  it("the ✕ in the field empties it and keeps the focus in it; it shows only while there is text", () => {
    answer.state = settled(oud);
    render(<SapilSearchDialog />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    typeQuery("oud");
    const clear = screen.getByRole("button", { name: "Clear" });
    // An icon, no visible word (owner 2026-12-31, as Swiss Arabian's).
    expect(clear.textContent).toBe("");
    expect(clear.querySelector("svg")).not.toBeNull();
    fireEvent.click(clear);
    const box = screen.getByRole("combobox", { name: "Search" });
    expect(box).toHaveValue("");
    expect(box).toHaveFocus();
    expect(screen.queryByRole("option")).toBeNull();
  });
});
