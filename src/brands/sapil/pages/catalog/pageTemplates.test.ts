import { describe, expect, it } from "vitest";
import { collectionDesign, productDesign } from "./pageTemplates";

describe("collection page design", () => {
  it("follows the market when the collection has no template of its own", () => {
    expect(collectionDesign({ template: null, marketDesign: 1, isSociety: false })).toBe(1);
    expect(collectionDesign({ template: null, marketDesign: 2, isSociety: false })).toBe(2);
    expect(collectionDesign({ template: null, marketDesign: 2, isSociety: true })).toBe("society");
  });

  it("lets the collection's own template lead over the market", () => {
    expect(collectionDesign({ template: "design-1", marketDesign: 2, isSociety: false })).toBe(1);
    expect(collectionDesign({ template: "design-2", marketDesign: 1, isSociety: false })).toBe(2);
    expect(collectionDesign({ template: "design-1", marketDesign: 2, isSociety: true })).toBe(1);
  });

  it("opens The Scent Society page only for that collection, and in the story when it asks for Design 2", () => {
    expect(collectionDesign({ template: "scent-society", marketDesign: 1, isSociety: true })).toBe("society");
    expect(collectionDesign({ template: "scent-society", marketDesign: 1, isSociety: false })).toBe(2);
    expect(collectionDesign({ template: "design-2", marketDesign: 2, isSociety: true })).toBe(2);
  });
});

describe("product page design", () => {
  it("lets the product's own template lead, else the market's", () => {
    expect(productDesign("design-1", 2)).toBe(1);
    expect(productDesign("design-2", 1)).toBe(2);
    expect(productDesign(null, 2)).toBe(2);
    expect(productDesign(undefined, 1)).toBe(1);
  });
});
