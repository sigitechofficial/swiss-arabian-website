import { describe, expect, it } from "vitest";
import { ApiClientError } from "@/lib/api/apiError";
import {
  getUserFacingErrorMessage,
  insufficientStockMessage,
} from "@/lib/api/userFacingErrors";
import { atLineLimit, fullLineMessage, lineLimitNote } from "./lineLimit";

describe("bag line limit", () => {
  it("stops + once the line holds as many as it can", () => {
    expect(atLineLimit({ quantity: 6, maxQuantity: 6 })).toBe(true);
    expect(atLineLimit({ quantity: 5, maxQuantity: 6 })).toBe(false);
  });

  it("never limits a line without a known limit", () => {
    expect(atLineLimit({ quantity: 40 })).toBe(false);
  });

  it("says how many are available when stock is the limit", () => {
    expect(lineLimitNote({ quantity: 6, maxQuantity: 6, limitedBy: "STOCK" })).toBe("Only 6 available");
    expect(lineLimitNote({ quantity: 1, maxQuantity: 1, limitedBy: "STOCK" })).toBe("Only 1 available");
  });

  it("names the per-order limit when the market's limit is the one reached (UAE-G461)", () => {
    // Plenty in stock, 9 per order: "Only 9 available" would be untrue.
    expect(lineLimitNote({ quantity: 9, maxQuantity: 9, limitedBy: "LINE_LIMIT" })).toBe("Limit 9 per order");
    expect(lineLimitNote({ quantity: 8, maxQuantity: 9, limitedBy: "LINE_LIMIT" })).toBeNull();
  });
});

describe("refused quantity messages", () => {
  it("raising the quantity in the bag above stock", () => {
    expect(
      insufficientStockMessage({ availableQty: "6", requestedQty: 7 }),
    ).toBe("Only 6 available.");
  });

  it("adding from a product page when the bag already holds all of it", () => {
    expect(insufficientStockMessage({ availableQty: "6", inBagQty: 6 })).toBe(
      "You already have all 6 in your bag.",
    );
    expect(insufficientStockMessage({ availableQty: "1", inBagQty: 1 })).toBe(
      "You already have the last one in your bag.",
    );
  });

  it("adding several when only some are left", () => {
    expect(insufficientStockMessage({ availableQty: "6", inBagQty: 4 })).toBe(
      "Only 6 available. You have 4 in your bag.",
    );
  });

  it("nothing in stock, or no numbers sent", () => {
    expect(insufficientStockMessage({ availableQty: "0", inBagQty: 0 })).toBe(
      "Sorry, this item is out of stock.",
    );
    expect(insufficientStockMessage(null)).toBe(
      "Sorry, there isn’t enough stock for that quantity.",
    );
  });

  it("is what a refused bag update shows, instead of the server's wording", () => {
    const error = new ApiClientError(
      400,
      {
        code: "CART_INSUFFICIENT_INVENTORY",
        message:
          "Insufficient inventory for SBTL104403: requested 7, available 6",
      },
      "req-1",
      { sku: "SBTL104403", requestedQty: 7, availableQty: "6" },
    );
    expect(getUserFacingErrorMessage(error)).toBe("Only 6 available.");
  });

  it("leaves every other error message as it was", () => {
    const error = new ApiClientError(400, {
      code: "CART_ITEM_NOT_SELLABLE",
      message: "Item X cannot be added to cart: blocked",
    });
    expect(getUserFacingErrorMessage(error)).toBe(
      "Item X cannot be added to cart: blocked",
    );
  });
});

describe("product page when the bag already holds all the stock", () => {
  it("uses the same words as the server's refusal", () => {
    expect(fullLineMessage({ maxQuantity: 6, limitedBy: "STOCK" })).toBe("You already have all 6 in your bag.");
    expect(fullLineMessage({ maxQuantity: 9, limitedBy: "LINE_LIMIT" })).toBe(
      "You can have up to 9 of this item in one order.",
    );
  });
});

describe("the market's per-line limit refused (UAE-G461)", () => {
  it("words the server's refusal with the limit", () => {
    const error = new ApiClientError(
      400,
      { code: "CART_LINE_QUANTITY_LIMIT", message: "You have reached the most of this item one order can hold." },
      "req-1",
      { sku: "SBTL104403", requestedQty: 10, maxQuantity: 9, inBagQty: 9 },
    );
    expect(getUserFacingErrorMessage(error)).toBe("You can have up to 9 of this item in one order.");
  });

  it("shows the server's own sentence when the limit is not sent", () => {
    const error = new ApiClientError(400, {
      code: "CART_LINE_QUANTITY_LIMIT",
      message: "You have reached the most of this item one order can hold.",
    });
    expect(getUserFacingErrorMessage(error)).toBe("You have reached the most of this item one order can hold.");
  });
});
