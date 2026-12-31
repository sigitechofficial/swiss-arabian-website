import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUiStore } from "@/stores/useUiStore";
import { useHeaderSearch } from "./useHeaderSearch";

const push = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/ar" }));
vi.mock("../utils/recentSearches", () => ({ rememberSearchQuery: remember }));
/** The search answer per query; `state` says how far the typed query's answer is. */
const answer = vi.hoisted(() => ({ state: "settled" as "searching" | "settled", hits: true, previous: null as string | null }));
const tracked = vi.hoisted(() => ({ viewed: vi.fn(), clicked: vi.fn() }));
vi.mock("@/lib/analytics/siteEvents", () => ({
  trackSearchResultsViewed: tracked.viewed,
  trackSearchResultClicked: tracked.clicked,
}));
vi.mock("./useSearchSuggest", () => ({
  useSearchSuggest: (q: string) => ({
    data:
      q.trim().length >= 2
        ? {
            // The words answered: the previous text's while the next answer is on its way.
            query: answer.previous ?? q.trim(),
            products: answer.hits ? [{ id: "1", slug: "berry-crush" }] : [],
            total: answer.hits ? 3 : 0,
            completions: [{ query: "oud royale", count: 2 }],
            reading: {
              query: q,
              correctedQuery: null,
              relaxed: false,
              unmatchedWords: [],
              named: [{ kind: "collection", key: "heritage", label: "Heritage", productCount: 6, filterCode: null }],
              explore: [],
            },
          }
        : null,
    isSearching: answer.state === "searching",
    isSettled: answer.state === "settled" && q.trim().length >= 2,
    isError: false,
  }),
}));

beforeEach(() => {
  answer.state = "settled";
  answer.hits = true;
  answer.previous = null;
  push.mockReset();
  remember.mockReset();
  tracked.viewed.mockReset();
  tracked.clicked.mockReset();
  useUiStore.getState().setSearchOpen(true);
});

describe("useHeaderSearch", () => {
  it("opens results for the query in the page's language and remembers it", () => {
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("oud"));
    act(() => result.current.goToResults());
    expect(remember).toHaveBeenCalledWith("oud");
    expect(push).toHaveBeenCalledWith("/ar/search?q=oud");
    expect(useUiStore.getState().searchOpen).toBe(false);
  });

  it("opens a hit's product page and clears the query on close", () => {
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("be"));
    act(() => result.current.goToHit(0));
    expect(push).toHaveBeenCalledWith("/ar/products/berry-crush");
    expect(result.current.query).toBe("");
    // A pick counts as a search of the typed words with its clicked result.
    expect(tracked.viewed).toHaveBeenCalledWith(expect.any(String), "be", 3);
    expect(tracked.clicked).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ id: "1" }), 1);
  });

  it("a pick made before the next answer came reports the answer it was made from, words and count", () => {
    answer.previous = "oud";
    answer.state = "searching";
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("oud royale"));
    act(() => result.current.goToHit(0));
    expect(tracked.viewed).toHaveBeenCalledExactlyOnceWith(expect.any(String), "oud", 3);
    expect(tracked.clicked).toHaveBeenCalledWith(tracked.viewed.mock.calls[0][0], expect.objectContaining({ id: "1" }), 1);
  });

  it("a place picked with no answer on screen is not a search with 0 results", () => {
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("o"));
    act(() => result.current.trackPlacePick());
    expect(tracked.viewed).not.toHaveBeenCalled();
    act(() => result.current.setQuery("oud"));
    act(() => result.current.trackPlacePick());
    expect(tracked.viewed).toHaveBeenCalledExactlyOnceWith(expect.any(String), "oud", 3);
  });

  it("offers completions and named collections, and opens a named one", () => {
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("heri"));
    expect(result.current.completions).toEqual([{ query: "oud royale", count: 2 }]);
    expect(result.current.named[0].key).toBe("heritage");
    act(() => result.current.goToNamed(result.current.named[0]));
    expect(push).toHaveBeenCalledWith("/ar/collections/heritage");
    expect(remember).toHaveBeenCalledWith("heri");
  });

  it("never says no matches while the typed query's answer is on its way (UAE-G830)", () => {
    answer.hits = false;
    answer.state = "searching";
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("oud"));
    expect(result.current.searching).toBe(true);
    expect(result.current.noMatches).toBe(false);
    answer.state = "settled";
    act(() => result.current.setQuery("ouds"));
    expect(result.current.searching).toBe(false);
    expect(result.current.noMatches).toBe(true);
  });

  it("does not say no matches for one letter (nothing was searched)", () => {
    answer.hits = false;
    const { result } = renderHook(() => useHeaderSearch({ limit: 8 }));
    act(() => result.current.setQuery("o"));
    expect(result.current.noMatches).toBe(false);
  });
});
