import { describe, expect, it } from "vitest";
import { orderDisplayNumber } from "./orderDisplayNumber";

describe("orderDisplayNumber (UAE-G191)", () => {
  it("shows the Shopify number of an order from the old store", () => {
    expect(orderDisplayNumber({ orderNumber: "SHP-shopify_urd1-1", displayNumber: "#SA42421" })).toBe("#SA42421");
  });

  it("falls back to the order number (older backends, platform orders)", () => {
    expect(orderDisplayNumber({ orderNumber: "UAE-1001" })).toBe("UAE-1001");
    expect(orderDisplayNumber({ orderNumber: "UAE-1001", displayNumber: " " })).toBe("UAE-1001");
    expect(orderDisplayNumber({ orderNumber: null, displayNumber: null })).toBeNull();
  });
});
