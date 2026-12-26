import { describe, expect, it } from "vitest";
import { mapCmsProduct, mapCmsProducts } from "./mapCmsProduct";

describe("mapCmsProduct", () => {
  it("maps sellable cards and drops missing slug", () => {
    const mapped = mapCmsProduct({
      productId: "p1",
      slug: "oud",
      name: "Oud",
      image: "https://cdn.example.com/o.jpg",
      isSellable: true,
      isVisible: true,
      priceSummary: { price: 250, currencyCode: "AED", hasValidPrice: true },
      inventorySummary: { hasAvailableInventory: true, availableQty: 3 },
      rating: { average: 4.3, count: 12 },
    });
    expect(mapped?.rating).toEqual({ average: 4.3, count: 12 });
    expect(mapped?.id).toBe("p1");
    expect(mapped?.slug).toBe("oud");
    expect(mapped?.price).toBe(250);
    expect(mapped?.isSellable).toBe(true);

    expect(
      mapCmsProduct({
        productId: "p2",
        slug: null,
        name: "No slug",
      }),
    ).toBeNull();
  });

  it("filters array input", () => {
    const list = mapCmsProducts([
      {
        productId: "p1",
        slug: "a",
        name: "A",
        isSellable: true,
        priceSummary: { price: 10, currencyCode: "AED", hasValidPrice: true },
      },
      null,
      { productId: "p2", name: "No slug" },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0].slug).toBe("a");
  });
  it("shows the short description as plain text (no HTML tags)", () => {
    const mapped = mapCmsProduct({
      productId: "p2",
      slug: "set",
      name: "Gift set",
      shortDescription: "<p><strong>Three</strong> fragrances&nbsp;&amp; a pouch.</p>",
    } as never);
    expect(mapped?.subtitle).toBe("Three fragrances & a pouch.");
  });

  it("keeps the scent's family codes for the homepage cards", () => {
    const card = { productId: "p1", slug: "rose-01", name: "ROSE 01" };
    expect(mapCmsProduct({ ...card, fragranceFamilyCodes: ["Rose", "floral"] })?.fragranceFamilyCodes).toEqual(["rose", "floral"]);
    expect(mapCmsProduct(card)?.fragranceFamilyCodes).toBeUndefined();
  });
});
