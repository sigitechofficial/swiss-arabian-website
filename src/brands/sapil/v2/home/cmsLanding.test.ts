import { describe, expect, it } from "vitest";
import type { CmsSection } from "@/features/cms/types/cmsHome.types";
import { cmsMoods, cmsSlugs, cmsTrend, cmsWorlds } from "./cmsLanding";

const product = (slug: string, name = slug) => ({ slug, name, image: `https://img/${slug}.webp`, images: [{ url: `https://img/${slug}.webp` }, { url: `https://img/${slug}-2.webp` }] });
const section = (type: string, data: Record<string, unknown>, position = 1): CmsSection => ({ id: `${type}-${position}`, type, position, data });

const home: CmsSection[] = [
  section("COLLECTION_SHOWCASE", {
    heading: "Collections",
    tiles: [
      {
        id: "tile-zeyn",
        title: "Zeyn",
        href: "/collections/zeyn",
        desktopImage: "https://cdn/zeyn.jpg",
        supportingText: "Warm and golden",
        summary: { productCount: 3, images: [{ slug: "fiery-passion", name: "Fiery Passion", url: "https://img/fp.webp" }] },
      },
      { id: "tile-empty", title: "Nothing", href: "/collections/none", summary: { images: [] } },
      { id: "tile-untitled", href: "/collections/x", summary: { images: [{ slug: "a", name: "A", url: "u" }] } },
    ],
  }),
  section("TRENDING_PRODUCTS", { heading: "Top sellers", products: ["a", "b", "c", "d"].map((s) => product(s)) }, 2),
  section(
    "MOOD_PICKER",
    {
      moods: [
        { id: "mood-1", name: "Confident", line: "Walk in like you own it.", products: [product("intense")], image: "https://cdn/confident.webp" },
        { id: "mood-2", name: "Calm", line: "Soft.", products: [] },
      ],
    },
    3,
  ),
];

describe("v2 landing content from the admin's homepage", () => {
  it("turns Collection showcase tiles into panels, leaving out tiles without a title or bottles", () => {
    expect(cmsWorlds(home)).toEqual({
      heading: "Collections",
      worlds: [
        {
          key: "tile-zeyn",
          title: "Zeyn",
          href: "/collections/zeyn",
          photo: "https://cdn/zeyn.jpg",
          line: "Warm and golden",
          count: 3,
          bottles: [{ slug: "fiery-passion", name: "Fiery Passion", image: "https://img/fp.webp", images: ["https://img/fp.webp"] }],
        },
      ],
    });
  });

  it("reads best sellers from Trending products, with every photo", () => {
    const trend = cmsTrend(home);
    expect(trend?.heading).toBe("Top sellers");
    expect(trend?.bottles.map((b) => b.slug)).toEqual(["a", "b", "c", "d"]);
    expect(trend?.bottles[0].images).toEqual(["https://img/a.webp", "https://img/a-2.webp"]);
  });

  it("keeps a mood's person photo and leaves out a mood without products", () => {
    expect(cmsMoods(home)).toEqual([
      { key: "mood-1", name: "Confident", line: "Walk in like you own it.", bottles: [expect.objectContaining({ slug: "intense" })], image: "https://cdn/confident.webp" },
    ]);
  });

  it("gives nothing when the homepage has no such section, so the page keeps the design's own", () => {
    expect(cmsWorlds([])).toBeNull();
    expect(cmsTrend(null)).toBeNull();
    expect(cmsMoods(undefined)).toBeNull();
    expect(cmsTrend([section("TRENDING_PRODUCTS", { products: [product("a")] })])).toBeNull();
  });

  it("lists every product these sections show, once", () => {
    expect(cmsSlugs(home).sort()).toEqual(["a", "b", "c", "d", "fiery-passion", "intense"]);
  });
});
