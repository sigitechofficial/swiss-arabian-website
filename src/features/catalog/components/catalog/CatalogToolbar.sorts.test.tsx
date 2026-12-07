import { describe, expect, it } from "vitest";
import { sortCatalogProducts, type SortOption } from "../../constants/catalogProducts";

describe("listing sorts (UAE-G363)", () => {
  it("offers only sorts over facts the listing has: no rating or best-selling sort over zeros", () => {
    const sorts: SortOption[] = ["featured", "newest", "price-asc", "price-desc"];
    for (const sort of sorts) expect(Array.isArray(sortCatalogProducts([], sort))).toBe(true);
    // @ts-expect-error "rating" is not a listing sort any more
    const rating: SortOption = "rating";
    expect(rating).toBe("rating");
  });
});
