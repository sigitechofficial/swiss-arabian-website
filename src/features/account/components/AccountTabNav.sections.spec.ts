import { describe, expect, it } from "vitest";
import { currentAccountTab } from "./AccountTabNav";

const tabs = ["/account", "/account/orders", "/account/profile", "/account/addresses", "/account/wishlist"];

describe("the account tab that holds a page (UAE-G914)", () => {
  it("marks a section's own tab, and the home tab only on the account home", () => {
    expect(currentAccountTab("/account", tabs)).toBe("/account");
    expect(currentAccountTab("/account/orders/abc", tabs)).toBe("/account/orders");
    expect(currentAccountTab("/account/addresses", tabs)).toBe("/account/addresses");
  });

  it("marks the tab a section without one belongs to", () => {
    expect(currentAccountTab("/account/security", tabs)).toBe("/account/profile");
    expect(currentAccountTab("/account/returns/r-1", tabs)).toBe("/account/orders");
    expect(currentAccountTab("/account/reviews", tabs)).toBe("/account/orders");
  });

  it("marks nothing when the tab it belongs to is not shown", () => {
    expect(currentAccountTab("/account/security", ["/account", "/account/orders"])).toBeNull();
  });
});
