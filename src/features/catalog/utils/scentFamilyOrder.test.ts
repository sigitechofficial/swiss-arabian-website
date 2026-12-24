import { describe, expect, it } from "vitest";
import { isAnotherWayToBuy, orderScentFamily } from "./scentFamilyOrder";

type Item = Parameters<typeof orderScentFamily>[0][number];
const item = (slug: string, more: Partial<Item> = {}): Item => ({ slug, tags: [], merchBadge: null, ...more });
const slugs = (items: Item[]) => orderScentFamily(items).map((product) => product.slug);

/** Owner, 2026-12-25: new launches (two at most), best sellers, then minis, gift sets, hair mists. */
describe("the order of More scents from this family", () => {
  it("puts two new launches first, keeps the best-seller order, and ends with minis and sets", () => {
    expect(
      slugs([
        item("shaghaf-oud-royale-miniature"),
        item("shaghaf-oud-ahmar", { merchBadge: "bestSeller" }),
        item("gpac151201", { tags: ["Gifting Collection"] }),
        item("shaghaf-oud-marine", { merchBadge: "new" }),
        item("shaghaf-oud-azraq"),
        item("shaghaf-amber-infusion", { merchBadge: "new" }),
        item("shaghaf-nectar", { merchBadge: "new" }),
      ]),
    ).toEqual([
      "shaghaf-oud-marine",
      "shaghaf-amber-infusion",
      "shaghaf-oud-ahmar",
      "shaghaf-oud-azraq",
      "shaghaf-nectar",
      "shaghaf-oud-royale-miniature",
      "gpac151201",
    ]);
  });

  it("starts with the best sellers when nothing is new", () => {
    expect(slugs([item("b"), item("a")])).toEqual(["b", "a"]);
  });

  it("knows minis, gift sets and hair mists by handle or tag, and no scent by accident", () => {
    for (const product of [
      item("shaghaf-mini-gift-set-i"),
      item("shaghaf-oud-1", { tags: ["hairmist"] }),
      item("x", { tags: ["30%giftset"] }),
    ])
      expect(isAnotherWayToBuy(product)).toBe(true);
    for (const slug of ["shaghaf-oud-cpo-12ml", "dominion", "feminine-oud", "minister"])
      expect(isAnotherWayToBuy(item(slug))).toBe(false);
  });
});
