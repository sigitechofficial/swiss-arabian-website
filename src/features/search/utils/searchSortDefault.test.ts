import { describe, expect, it } from "vitest";
import { SEARCH_SORT_OPTIONS } from "../constants";
import { parseSearchSort, searchHref } from "./searchUrl";

describe("search results start in Best match order (C18)", () => {
  it("no sort in the address means Best match, listed first", () => {
    expect(parseSearchSort(null)).toBe("relevance");
    expect(parseSearchSort("bogus")).toBe("relevance");
    expect(SEARCH_SORT_OPTIONS[0]).toEqual({
      value: "relevance",
      label: "search.sortOption.bestMatch",
    });
  });

  it("keeps the default out of the address and other choices in it", () => {
    expect(searchHref({ q: "oud", sort: "relevance" })).toBe("/search?q=oud");
    expect(searchHref({ q: "oud", sort: "newest" })).toBe(
      "/search?q=oud&sort=newest",
    );
  });
});
