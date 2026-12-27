import { describe, expect, it } from "vitest";
import { orderLineAmount } from "./OrderLineOffers";

const line = { orderLineId: "l1", sku: "RO-100", unitPrice: "100.00", quantity: "2", currencyCode: "AED" };

describe("orderLineAmount", () => {
  it("is the line after its offers, not the list price", () => {
    expect(orderLineAmount(null, { ...line, discountedAmount: "160.00" }, "AED")).toBe(160);
  });

  it("is the price itself without offers, and nothing for a gift", () => {
    expect(orderLineAmount(null, line, "AED")).toBe(200);
    expect(orderLineAmount(null, { ...line, isGift: true }, "AED")).toBe(0);
  });
});
