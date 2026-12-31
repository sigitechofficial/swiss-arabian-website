import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavbarSearchDropdown } from "./NavbarSearchDropdown";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
vi.mock("@/lib/brand", () => ({ getBrand: () => ({ catalog: { newInCollection: "new-launches" } }) }));
type SuggestState = {
  products: unknown[];
  isSearching: boolean;
  isSettled: boolean;
  isError: boolean;
  completions?: unknown[];
  named?: unknown[];
  correctedQuery?: string | null;
  /** The words answered, when not yet what is typed. */
  query?: string;
};
const search = vi.hoisted(() => ({ state: { products: [], isSearching: false, isSettled: false, isError: false } as SuggestState }));
const push = vi.hoisted(() => vi.fn());
vi.mock("@/features/search", () => ({ SEARCH_MIN_QUERY_LENGTH: 2 }));
vi.mock("@/features/search/hooks/useSearchSuggest", () => ({
  useSearchSuggest: (q: string) => ({
    data:
      q.trim().length >= 2
        ? {
            query: search.state.query ?? q.trim(),
            products: search.state.products,
            total: search.state.products.length,
            completions: search.state.completions ?? [],
            reading: {
              query: q,
              correctedQuery: search.state.correctedQuery ?? null,
              relaxed: false,
              unmatchedWords: [],
              named: search.state.named ?? [],
              explore: [],
            },
          }
        : null,
    isSearching: search.state.isSearching,
    isSettled: search.state.isSettled,
    isError: search.state.isError,
  }),
}));
const tracked = vi.hoisted(() => ({ viewed: vi.fn(), clicked: vi.fn() }));
vi.mock("@/lib/analytics/siteEvents", () => ({ trackSearchResultsViewed: tracked.viewed, trackSearchResultClicked: tracked.clicked }));
vi.mock("@/features/search/hooks/useSearchShortcuts", () => ({ useSearchShortcuts: () => [] }));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("@/features/search/hooks/useRecentSearches", () => ({
  useRecentSearches: () => ({ items: [], remember: vi.fn() }),
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ children, ...props }: React.ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

/**
 * Azure dev, 2026-12-24: with the page scrolled to its end, the results and "New in" ran past the
 * bottom of the screen under the sticky header and could not be reached. The panel scrolls inside the
 * room left below it, measured again when the window changes.
 */
describe("NavbarSearchDropdown", () => {
  afterEach(() => vi.restoreAllMocks());

  it("scrolls inside the room below the panel, never past the screen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 76 } as DOMRect);
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 600 });
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));

    const scroll = document.querySelector<HTMLElement>("[data-search-drop-scroll]");
    expect(scroll).not.toBeNull();
    expect(scroll?.className).toContain("overflow-y-auto");
    expect(scroll?.className).toContain("overscroll-contain");
    // 600 px screen − 76 px top − 16 px margin.
    expect(scroll?.style.maxHeight).toBe("508px");

    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(scroll?.style.maxHeight).toBe("708px");
  });

  it("keeps a usable height on a very short screen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 300 } as DOMRect);
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 360 });
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(document.querySelector<HTMLElement>("[data-search-drop-scroll]")?.style.maxHeight).toBe("160px");
  });

  it.each([
    ["still searching", { isSearching: true }, "search.searching"],
    ["the search failed", { isError: true }, "search.unreachable"],
    ["the server found nothing", { isSettled: true }, "search.drop.empty"],
  ])("says so when %s", (_name, state, message) => {
    search.state = { products: [], isSearching: false, isSettled: false, isError: false, ...state };
    render(<NavbarSearchDropdown />);
    fireEvent.focus(screen.getByRole("combobox"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "oud" } });
    expect(screen.getByRole("status")).toHaveTextContent(message);
  });

  it("closes when Tab moves on past it", () => {
    render(<><NavbarSearchDropdown /><button type="button">next</button></>);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    expect(document.querySelector("[data-search-drop-scroll]")).not.toBeNull();
    fireEvent.blur(box, { relatedTarget: screen.getByRole("button", { name: "next" }) });
    expect(document.querySelector("[data-search-drop-scroll]")).toBeNull();
  });

  it("shows the corrected spelling and completions, then the products, then one Shop by row; the arrows follow that order (owner 2026-12-31)", () => {
    push.mockReset();
    search.state = {
      products: [{ id: "p1", slug: "vanilla-01", title: "Vanilla 01", formatLabel: "EDP - 50ML" }],
      isSearching: false,
      isSettled: true,
      isError: false,
      correctedQuery: "vanilla",
      completions: [
        { query: "vanilla toffee", count: 2 },
        { query: "vanilla oud", count: 2 },
        { query: "vanilla musk", count: 1 },
      ],
      named: [{ kind: "family", key: "gourmand", label: "Gourmand", productCount: 8, filterCode: null }],
    };
    render(<NavbarSearchDropdown />);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "vanila" } });
    // Three rows of words at most, then the product, then the chips.
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "search.didYouMean",
      "vanilla toffee",
      "vanilla oud",
      "Vanilla 01EDP - 50ML",
      "Gourmand",
    ]);
    expect(screen.getByRole("group", { name: "search.drop.shopBy" })).toHaveTextContent("Gourmand");
    // Two sizes of one name are told apart by the bottle's type and size.
    expect(screen.getByText("EDP - 50ML")).toBeInTheDocument();
    for (let i = 0; i < 4; i += 1) fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box).toHaveAttribute("aria-activedescendant", "nav-search-p-p1");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box).toHaveAttribute("aria-activedescendant", "nav-search-n-family-gourmand");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/products?fragranceFamily=gourmand");
  });

  it.each([
    ["Enter", (box: HTMLElement) => {
      fireEvent.keyDown(box, { key: "ArrowDown" });
      fireEvent.keyDown(box, { key: "Enter" });
    }],
    ["a click", () => fireEvent.click(screen.getByRole("option", { name: /Vanilla 01/ }))],
  ])("a product picked by %s before the next answer came reports the words and count it was picked from", (_how, pick) => {
    tracked.viewed.mockReset();
    tracked.clicked.mockReset();
    search.state = {
      query: "vanilla",
      products: [{ id: "p1", slug: "vanilla-01", title: "Vanilla 01" }],
      isSearching: true,
      isSettled: false,
      isError: false,
    };
    render(<NavbarSearchDropdown />);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "vanilla toffee" } });
    pick(box);
    expect(tracked.viewed).toHaveBeenCalledExactlyOnceWith(expect.any(String), "vanilla", 1);
    expect(tracked.clicked).toHaveBeenCalledExactlyOnceWith(tracked.viewed.mock.calls[0][0], expect.objectContaining({ id: "p1" }), 1);
  });

  it("Shop by: a family and a note named alike are one chip to the family; families, collections, notes", () => {
    search.state = {
      products: [],
      isSearching: false,
      isSettled: true,
      isError: false,
      named: [
        { kind: "note", key: "oud", label: "Oud", productCount: 4, filterCode: null },
        // Casing is read by parseSearchReading (searchReading.test.ts); this mock hands the label as shown.
        { kind: "collection", key: "oriental-oud", label: "Oriental Oud", productCount: 3, filterCode: null },
        { kind: "family", key: "oud", label: "Oud", productCount: 7, filterCode: null },
        { kind: "collection", key: "oud", label: "Oud", productCount: 5, filterCode: null },
        { kind: "note", key: "rose", label: "Rose", productCount: 2, filterCode: null },
      ],
    };
    render(<NavbarSearchDropdown />);
    const box = screen.getByRole("combobox");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "oud" } });
    const row = screen.getByRole("group", { name: "search.drop.shopBy" });
    expect([...row.querySelectorAll("[role=option]")].map((o) => [o.textContent, o.getAttribute("href")])).toEqual([
      ["Oud", "/products?fragranceFamily=oud"],
      ["Oriental Oud", "/collections/oriental-oud"],
      ["Rose", "/search?q=Rose"],
    ]);
  });
});
