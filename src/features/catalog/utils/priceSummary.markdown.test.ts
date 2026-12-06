import { describe, expect, it } from "vitest";
import { readMarkdown } from "./priceSummary";

/** UAE-G450: the was-price and percentage come from the server, one rule for every surface. */
describe("readMarkdown", () => {
  it("reads the server's markdown", () => {
    expect(readMarkdown({ markdown: { compareAtPrice: "14.500", percentOff: 30 } })).toEqual({ compareAtPrice: 14.5, percentOff: 30 });
  });

  it("works nothing out from a bare compare-at price", () => {
    expect(readMarkdown({ price: "120", compareAtPrice: "150" })).toBeNull();
  });

  it("refuses a percentage that is not a whole number from the server", () => {
    expect(readMarkdown({ markdown: { compareAtPrice: "150", percentOff: 19.99 } })).toBeNull();
  });
});
