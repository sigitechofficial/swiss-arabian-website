import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SapilSearchPage } from "./SapilSearchPage";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/search", useRouter: () => ({ push: vi.fn(), replace }) }));
const answer = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock("@/features/search", () => ({ SEARCH_MIN_QUERY_LENGTH: 2, useCatalogSearch: () => answer.state }));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("@/lib/analytics/useAdEvents", () => ({ useAdSearch: () => {} }));
vi.mock("@/lib/analytics/siteEvents", () => ({ trackSearchResultsViewed: vi.fn(), trackSearchResultClicked: vi.fn() }));
vi.mock("../../components/catalog/ProductGrid", () => ({ ProductGrid: () => <div data-testid="grid" />, GridMessage: () => null }));
vi.mock("../../components/catalog/InfiniteMore", () => ({ InfiniteMore: () => null }));
vi.mock("../../components/catalog/ListingToolbar", () => ({ ListingToolbar: () => null }));

const named = [
  { kind: "family", key: "woody", label: "Woody", productCount: 9, filterCode: null },
  { kind: "note", key: "woody", label: "Woody", productCount: 3, filterCode: null },
];

beforeEach(() => {
  replace.mockClear();
  answer.state = {
    products: [{ id: "p1", slug: "a", title: "A" }],
    total: 1,
    isLoading: false,
    isError: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: () => {},
    reading: { query: "woody", correctedQuery: null, relaxed: false, unmatchedWords: [], named, explore: [] },
  };
});

/** Owner 2026-12-31: the kind once per group, never on every chip; an ✕ in the field, not "Clear". */
describe("SapilSearchPage", () => {
  it("groups the named places: Woody under Scent family and under Note, the chips with the name only", () => {
    render(<SapilSearchPage query="woody" />);
    const family = screen.getByRole("list", { name: "Scent family" });
    const note = screen.getByRole("list", { name: "Note" });
    expect(within(family).getAllByRole("link").map((a) => a.textContent)).toEqual(["Woody"]);
    expect(within(note).getAllByRole("link").map((a) => a.textContent)).toEqual(["Woody"]);
  });

  it("the ✕ in the field clears it and the search, and keeps the focus in it", () => {
    render(<SapilSearchPage query="woody" />);
    const clear = screen.getByRole("button", { name: "Clear" });
    expect(clear.textContent).toBe("");
    fireEvent.click(clear);
    const field = screen.getByRole("searchbox");
    expect(field).toHaveValue("");
    expect(field).toHaveFocus();
    expect(replace).toHaveBeenCalledWith("/search", { scroll: false });
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });
});
