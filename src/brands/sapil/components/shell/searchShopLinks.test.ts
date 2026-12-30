import { describe, expect, it } from "vitest";
import { foldSearchText, matchShopLinks, searchShopLinks } from "./searchShopLinks";

const links = [
  { id: "1", label: "Oudelicious", href: "/collections/oudelicious" },
  { id: "2", label: "Royale Oud", href: "/collections/royale" },
  { id: "3", label: "Cloud Nine", href: "/collections/cloud" },
  { id: "4", label: "Émotion pour Elle", href: "/collections/emotion" },
  { id: "5", label: "عود ملكي", href: "/collections/oud-ar" },
];

describe("search: the shop's places matched by name", () => {
  it("matches each typed word at the start of a word, names starting with it first", () => {
    expect(matchShopLinks(links, "oud").map((l) => l.id)).toEqual(["1", "2"]);
    expect(matchShopLinks(links, "royale oud").map((l) => l.id)).toEqual(["2"]);
  });

  it("ignores case and accents, and works in any script", () => {
    expect(foldSearchText("Émotion")).toBe("emotion");
    expect(matchShopLinks(links, "EMOTION elle").map((l) => l.id)).toEqual(["4"]);
    expect(matchShopLinks(links, "عود").map((l) => l.id)).toEqual(["5"]);
  });

  it("nothing typed, nothing matched; the limit holds", () => {
    expect(matchShopLinks(links, "  ")).toEqual([]);
    expect(matchShopLinks(links, "o", 1)).toHaveLength(1);
  });

  it("lists each place once, quick links first, and skips the home page and anchors", () => {
    const places = searchShopLinks(
      [{ id: "q", label: "Royale", href: "/collections/royale" }],
      [
        {
          id: "m",
          label: "Home",
          href: "/",
          options: [
            { id: "a", label: "Royale Oud", href: "/collections/royale" },
            { id: "b", label: "Mood", href: "#mood" },
            { id: "c", label: "Zeyn", href: "/collections/zeyn" },
          ],
          columns: [{ id: "col", heading: "More", links: [{ id: "d", label: "Gifts", href: "/collections/gifts" }] }],
        },
      ],
    );
    expect(places.map((p) => p.label)).toEqual(["Royale", "Zeyn", "Gifts"]);
  });
});
