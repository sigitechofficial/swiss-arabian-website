import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUiStore } from "@/stores/useUiStore";
import { useHeaderSearch } from "./useHeaderSearch";

const push = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/ar" }));
vi.mock("../utils/recentSearches", () => ({ rememberSearchQuery: remember }));
/** The search answer per query; `state` says how far the typed query's answer is. */
const answer = vi.hoisted(() => ({ state: "settled" as "searching" | "settled", hits: true }));
vi.mock("./useCatalogSearch", () => ({
  useCatalogSearch: (q: string) => ({
    products: q && answer.hits ? [{ id: "1", slug: "berry-crush" }] : [],
    isSearching: answer.state === "searching",
    isSettled: answer.state === "settled" && q.length >= 2,
  }),
}));

beforeEach(() => {
  answer.state = "settled";
  answer.hits = true;
  push.mockReset();
  remember.mockReset();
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
