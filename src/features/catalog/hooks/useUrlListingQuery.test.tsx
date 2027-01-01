import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUrlListingQuery } from "./useUrlListingQuery";

const address = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(address.value) }));

const read = (search: string, page = 1, serverSort?: "featured" | "price_desc") => {
  address.value = search;
  return renderHook(() => useUrlListingQuery(page, serverSort)).result.current;
};

describe("useUrlListingQuery", () => {
  beforeEach(() => {
    address.value = "";
  });

  it("uses the server's page when the address names no sort, or the sort the server used", () => {
    expect(read("", 1, "featured")).toMatchObject({ useServerListing: true, listingQuery: { page: 1 } });
    expect(read("", 1, "featured").listingQuery.sort).toBeUndefined();
    expect(read("sort=featured", 1, "featured").useServerListing).toBe(true);
    expect(read("sort=price_desc", 1, "price_desc").useServerListing).toBe(true);
    expect(read("").useServerListing).toBe(true);
  });

  it("loads the listing for another sort, page or filter", () => {
    expect(read("sort=price_desc", 1, "featured").useServerListing).toBe(false);
    expect(read("sort=featured", 1, "price_desc").useServerListing).toBe(false);
    expect(read("sort=featured").useServerListing).toBe(false);
    expect(read("page=2", 1, "featured").useServerListing).toBe(false);
    expect(read("minPrice=50", 1, "featured").useServerListing).toBe(false);
  });
});
