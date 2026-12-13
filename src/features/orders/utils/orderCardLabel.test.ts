import { describe, expect, it } from "vitest";
import { orderCardLabel } from "./orderCardLabel";

describe("orderCardLabel (D144, both brands)", () => {
  it("names the card scheme and its last digits", () => {
    expect(orderCardLabel({ brand: "visa", last4: "4242" }, "Card")).toMatch(/Visa .*4242/);
  });
  it("an unknown scheme reads as the shop's card word", () => {
    expect(orderCardLabel({ brand: null, last4: "4242" }, "Card")).toMatch(/^Card .*4242/);
  });
  it("no card details: nothing", () => {
    expect(orderCardLabel(null, "Card")).toBeNull();
    expect(orderCardLabel({ brand: "visa", last4: null }, "Card")).toBeNull();
  });
});
