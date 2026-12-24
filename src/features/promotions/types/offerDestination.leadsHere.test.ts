import { describe, expect, it } from "vitest";
import { offerLeadsHere } from "./offerDestination";

const list = (path: string) => ({ kind: "list" as const, path });

describe("offerLeadsHere", () => {
  it("is the collection the shopper is on, under any market and language prefix", () => {
    expect(offerLeadsHere(list("/collections/concentrated-perfume-oils"), "/~URD1/collections/concentrated-perfume-oils")).toBe(true);
    expect(offerLeadsHere(list("/collections/concentrated-perfume-oils"), "/~URD1/ar/collections/concentrated-perfume-oils/")).toBe(true);
  });

  it("is not another collection, a longer slug or a product list with a query", () => {
    expect(offerLeadsHere(list("/collections/oils"), "/~URD1/collections/perfume-oils")).toBe(false);
    expect(offerLeadsHere(list("/collections/oils"), "/~URD1/collections/men")).toBe(false);
    expect(offerLeadsHere(list("/products?offer=A"), "/~URD1/products")).toBe(false);
    expect(offerLeadsHere({ kind: "none", path: null }, "/~URD1/collections/men")).toBe(false);
  });
});
