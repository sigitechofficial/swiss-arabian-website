import { describe, expect, it } from "vitest";
import type { NavItem } from "../types/navigation";
import { shopByLinks } from "./shopByLinks";

const item = (id: string, label: string, href: string | null, type: NavItem["type"] = "COLLECTION", children?: NavItem[]): NavItem =>
  ({ id, label, slug: null, type, href, children }) as NavItem;

const header = [
  item("g1", "Perfumes", null, "GROUP_HEADER", [
    item("c1", "Perfume oils", "/collections/perfume-oil"),
    item("c2", "Incense", "/collections/incense"),
  ]),
  item("g2", "Gifts", null, "GROUP_HEADER", [item("c3", "Incense again", "/collections/incense")]),
];

// QA-62: the categories (Incense, Perfume oils…) the live store shows in a row under the header.
describe("the Shop by row's links", () => {
  it("uses the market's Shop by menu, in its order", () => {
    const menu = [item("m1", "Sale", "/collections/sale", "URL"), item("m2", "Minis", "/collections/minis")];
    expect(shopByLinks(menu, header, { menu: 20, fallback: 16 }).map((l) => l.label)).toEqual(["Sale", "Minis"]);
  });

  it("without one, the header menu's collections, each once", () => {
    expect(shopByLinks(null, header, { menu: 20, fallback: 16 }).map((l) => l.href)).toEqual([
      "/collections/perfume-oil",
      "/collections/incense",
    ]);
  });

  it("nothing when neither has a link", () => {
    expect(shopByLinks([], [], { menu: 20, fallback: 16 })).toEqual([]);
  });
});
