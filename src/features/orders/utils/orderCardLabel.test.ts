import { describe, expect, it } from "vitest";
import { orderCardLabel } from "./orderCardLabel";

describe("orderCardLabel (D144, both brands)", () => {
  it("names the card scheme and its last digits", () => {
    expect(orderCardLabel({ brand: "visa", last4: "4242" }, "Card")).toBe("\u2068Visa\u2069 \u2066•••• 4242\u2069");
  });
  it("isolates the name and the number, so an Arabic page keeps their order (UAE-G1303)", () => {
    const label = orderCardLabel({ brand: "visa", brandName: "Visa", last4: "4242" }, "بطاقة") ?? "";
    // The name in its own direction (FSI … PDI), the masked number always left to right (LRI … PDI).
    expect(label.startsWith("\u2068Visa\u2069")).toBe(true);
    expect(label.endsWith("\u2066•••• 4242\u2069")).toBe(true);
  });
  it("an unknown scheme reads as the shop's card word", () => {
    expect(orderCardLabel({ brand: null, last4: "4242" }, "Card")).toBe("\u2068Card\u2069 \u2066•••• 4242\u2069");
  });
  it("no card details: nothing", () => {
    expect(orderCardLabel(null, "Card")).toBeNull();
    expect(orderCardLabel({ brand: "visa", last4: null }, "Card")).toBeNull();
  });
});
