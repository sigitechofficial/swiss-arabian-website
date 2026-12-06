import { describe, expect, it } from "vitest";
import { toCatalogProduct } from "./toCatalogProduct";

describe("toCatalogProduct (UAE-G219)", () => {
  it("guesses nothing the API did not send", () => {
    const card = toCatalogProduct({
      id: "p1",
      slug: "turbo-lighter",
      title: "Turbo Lighter",
      subtitle: "Accessories",
      price: 10,
      currency: "AED",
    });
    expect(card.concentration).toBeNull();
    expect(card.collection).toBe("");
    expect(card.note).toBe("");
    expect(card).not.toHaveProperty("rating");
    expect(card).not.toHaveProperty("sales");
  });

  it("does not take facts from the design-time catalog for a real slug", () => {
    const card = toCatalogProduct({
      id: "p2",
      slug: "shaghaf-oud-tonka",
      title: "Shaghaf Oud Tonka",
      price: 100,
      currency: "AED",
    });
    expect(card.concentration).toBeNull();
    expect(card).not.toHaveProperty("rating");
  });

  it("keeps what the API sends", () => {
    const card = toCatalogProduct({
      id: "p3",
      slug: "x",
      title: "X Extrait",
      price: 1,
      currency: "AED",
      concentration: "edp",
      houseCollection: "shaghaf",
      featuredNote: "oud",
    });
    expect(card).toMatchObject({ concentration: "edp", collection: "shaghaf", note: "oud" });
  });
});
