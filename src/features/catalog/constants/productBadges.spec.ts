import { describe, expect, it } from "vitest";
import { productBadgeFromApi } from "./productBadges";

/**
 * UAE-G645 (decision 44): the badge is the backend's, from the market's rules in the admin. The
 * website only names what it receives; tags and product slugs no longer decide anything here.
 */
describe("productBadgeFromApi", () => {
  it("reads the backend's badge", () => {
    expect(productBadgeFromApi("NEW")).toBe("new");
    expect(productBadgeFromApi("BEST_SELLER")).toBe("bestSeller");
  });

  it("shows nothing for no badge or a value it does not know", () => {
    expect(productBadgeFromApi(null)).toBeNull();
    expect(productBadgeFromApi(undefined)).toBeNull();
    expect(productBadgeFromApi("SELLABLE")).toBeNull();
    expect(productBadgeFromApi("new")).toBeNull();
  });
});
