import { describe, expect, it } from "vitest";
import { collectionLinksFromMenu, collectionSlugOf } from "./useV2Collections";

const item = (id: string, label: string, href: string | null, options: Array<[string, string]> = []) => ({
  id,
  label,
  href,
  options: options.map(([l, h], i) => ({ id: `${id}-${i}`, label: l, href: h })),
  columns: [],
});

describe("v2 Collections menu (from the market's header menu)", () => {
  it("reads the collection a link opens, with or without a language prefix or host", () => {
    expect(collectionSlugOf("/collections/the-scent-society")).toBe("the-scent-society");
    expect(collectionSlugOf("/ar/collections/zeyn?sort=price")).toBe("zeyn");
    expect(collectionSlugOf("https://uae.sapil.com/collections/sarab#top")).toBe("sarab");
    expect(collectionSlugOf("/products/musk-to-dawn")).toBeNull();
    expect(collectionSlugOf(null)).toBeNull();
  });

  it("takes the menu entry with the most collection links, in the admin's order, each collection once", () => {
    const links = collectionLinksFromMenu([
      item("a", "Shop", "/products", [["Best sellers", "/collections/best-sellers"]]),
      item("b", "Collections", null, [
        ["Zeyn", "/collections/zeyn"],
        ["Sarab", "/collections/sarab"],
        ["Zeyn again", "/collections/zeyn"],
        ["Gifts", "/pages/gifts"],
      ]),
    ]);
    expect(links.map((l) => l.label)).toEqual(["Zeyn", "Sarab"]);
  });

  it("without such an entry, every collection link of the header menu; none when the menu has none", () => {
    expect(collectionLinksFromMenu([item("a", "New", "/collections/new"), item("b", "About", "/pages/about")]).map((l) => l.href)).toEqual([
      "/collections/new",
    ]);
    expect(collectionLinksFromMenu([item("b", "About", "/pages/about")])).toEqual([]);
  });
});
