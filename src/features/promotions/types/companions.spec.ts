import { describe, expect, it } from "vitest";
import { companionCard } from "../hooks/useProductCompanions";
import { readCompanionPreview, readProductCompanions } from "./companions";

describe("product companions", () => {
  it("keeps a heading only when products survive", () => {
    const parsed = readProductCompanions({
      current: { productId: "p1", sku: "AAA", title: "Wajd", price: "AED 190.00", inStock: true },
      groups: [
        { id: "range", heading: "More from Shaghaf.", seeAllPath: "/collections/shaghaf", products: [
          { productId: "p2", sku: "BBB", title: "Oud", price: "AED 100.00", inStock: true },
        ] },
        { id: "pairs", heading: "Pairs well with.", products: [{ sku: "NOID" }] },
      ],
      copy: { addSelected: "Add selected" },
    });
    expect(parsed.groups.map((group) => group.heading)).toEqual(["More from Shaghaf."]);
    expect(parsed.current?.sku).toBe("AAA");
    expect(JSON.stringify(parsed)).not.toContain("also bought");
  });

  it("reads the server quote without inventing a saving", () => {
    expect(readCompanionPreview({
      beforeSavings: "AED 190.00",
      promotionSaving: null,
      yourTotal: "AED 190.00",
      message: "No extra saving on this selection.",
      readyToAdd: true,
    }).promotionSaving).toBeNull();
  });
});

const row = {
  productId: "p1",
  sku: "S1",
  slug: "private-oud",
  title: "Private Oud",
  image: null,
  price: "AED 100.00",
  amount: "100.00",
  inStock: true,
  fragranceFamilyCodes: ["Oud", "amber"],
};

describe("companion products", () => {
  // Owner, 2026-12-25: the bought-together cards named no notes; the API sent them and they were dropped here.
  it("keep the scent's notes, on the tick card and on the product card", () => {
    const { current, groups } = readProductCompanions({ current: row, groups: [{ id: "pairs", heading: "Pairs well with.", products: [row] }] });
    expect(current?.fragranceFamilyCodes).toEqual(["oud", "amber"]);
    expect(companionCard(groups[0].products[0], "AED")?.fragranceFamilyCodes).toEqual(["oud", "amber"]);
  });

  it("are still read without notes", () => {
    const { current } = readProductCompanions({ current: { ...row, fragranceFamilyCodes: undefined }, groups: [] });
    expect(current).toMatchObject({ sku: "S1", fragranceFamilyCodes: undefined });
  });
});
