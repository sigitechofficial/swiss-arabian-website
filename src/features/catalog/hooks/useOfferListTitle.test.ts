import { describe, expect, it } from "vitest";
import { titleWithName } from "./useOfferListTitle";

describe("titleWithName", () => {
  it("replaces the page's own name and keeps the site's", () => {
    expect(titleWithName("All products – Swiss Arabian UAE", "Home Fragrances 50% off")).toBe(
      "Home Fragrances 50% off – Swiss Arabian UAE",
    );
  });

  it("is the name alone when the title has no site part", () => {
    expect(titleWithName("All products", "20% off")).toBe("20% off");
  });
});
