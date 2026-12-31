import { describe, expect, it } from "vitest";
import { formatMessage } from "@/lib/i18n/messages";
import type { ProductSummary } from "@/features/catalog/types/product";
import { ENGLISH } from "../../i18n/catalog";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import {
  discountPercent,
  productGender,
  productTile,
  toSapilCardModel,
} from "./productCardModel";
import { formatSapilPrice } from "../shared/money";
import { productDisplayPrice } from "@/features/catalog/utils/displayPrice";
import { aed } from "@/test/money";

const messages = Object.fromEntries(
  Object.entries(ENGLISH).flatMap(([area, entries]) => Object.entries(entries).map(([k, v]) => [`${area}.${k}`, v])),
);
const t: SapilTranslator = (key, values) => formatMessage("en", messages as never, key, values);

const berry: ProductSummary = {
  id: "p1",
  slug: "berry-crush",
  title: "Berry Crush",
  price: 63,
  compareAtPrice: 90,
  markdown: { compareAtPrice: 90, percentOff: 30 },
  currency: "AED",
  imageUrl: "https://cdn/berry.webp",
  concentration: "edp",
  tags: ["Unisex", "Fruity"],
  tileColor: "pink",
};

describe("productCardModel", () => {
  it("formats prices like v9 in English and with Intl elsewhere", () => {
    expect(formatSapilPrice(63, "AED", "en")).toBe(`${aed("63")}`);
    expect(formatSapilPrice(19.75, "AED", "en")).toBe(`${aed("19.75")}`);
    expect(formatSapilPrice(63, "AED", "ar")).toMatch(/٦٣|63/);
    expect(formatSapilPrice(10.12, "KWD", "en")).toBe("KWD 10.120");
    expect(formatSapilPrice("10.000", "KWD", "en")).toBe("KWD 10");
  });

  it("puts every product on the warm stone, whatever pastel it carries (owner 2026-12-30)", () => {
    expect(productTile({ tileColor: "MINT" })).toBe("var(--sapil-stone)");
    expect(productTile({ tileColor: "#ff00aa" })).toBe("var(--sapil-stone)");
    expect(productTile({})).toBe("var(--sapil-stone)");
  });

  it("shows the server's markdown percentage, never one worked out from the prices (UAE-G450)", () => {
    // 1 - 63/90 = 30%, 1 - 66.5/100 = 33.5%: the server says 33 (rounded down), the client used to say 34.
    expect(discountPercent({ markdown: { compareAtPrice: 100, percentOff: 33 } })).toBe(33);
    expect(discountPercent({ markdown: null })).toBeNull();
    expect(discountPercent({})).toBeNull();
  });

  it("reads who it's for from catalog tags", () => {
    expect(productGender({ tags: ["Women"] })).toBe("her");
    expect(productGender({ tags: ["gender:men"] })).toBe("him");
    expect(productGender({ tags: ["Fruity"] })).toBeNull();
  });

  it("maps a product summary to the card", () => {
    const model = toSapilCardModel(berry, t, "en");
    expect(model).toMatchObject({
      name: "Berry Crush",
      href: "/products/berry-crush",
      tile: "var(--sapil-stone)",
      price: `${aed("63")}`,
      was: `${aed("90")}`,
      discountPercent: 30,
      tags: ["EDP", "Unisex"],
      shape: "bottle",
      outOfStock: false,
      unavailable: false,
    });
    expect(toSapilCardModel({ ...berry, inStock: false }, t, "en").outOfStock).toBe(true);
    expect(toSapilCardModel({ ...berry, price: null }, t, "en").price).toBe("Unavailable");
    expect(toSapilCardModel({ ...berry, title: "Nancy Pink Gift Set" }, t, "en").shape).toBe("gift");
  });

  it("reads the display price it is given: the automatic discount's price, the price before it struck (D56, as SA)", () => {
    const amber: ProductSummary = { ...berry, price: 180, compareAtPrice: null, markdown: null };
    // The 10% automatic discount: 162, was 180 (the bag charges 162).
    expect(toSapilCardModel(amber, t, "en", productDisplayPrice(amber, 162))).toMatchObject({ price: `${aed("162")}`, was: `${aed("180")}`, discountPercent: null });
    // Also marked down: the struck price is the compare-at price, and no markdown badge (it is not the price shown).
    expect(toSapilCardModel(berry, t, "en", productDisplayPrice(berry, 50))).toMatchObject({ price: `${aed("50")}`, was: `${aed("90")}`, discountPercent: null });
    // No offer price: the catalogue price (and markdown), as with no display price given.
    expect(toSapilCardModel(amber, t, "en", productDisplayPrice(amber, null))).toMatchObject({ price: `${aed("180")}`, was: undefined });
    expect(toSapilCardModel(berry, t, "en")).toEqual(toSapilCardModel(berry, t, "en", productDisplayPrice(berry, null)));
    // No price at all: unavailable.
    expect(toSapilCardModel({ ...amber, price: null }, t, "en", productDisplayPrice({ ...amber, price: null }, 162)).price).toBe("Unavailable");
  });

  it("shows a Kuwait card in KWD with its three decimals", () => {
    const model = toSapilCardModel({ ...berry, price: 10.12, compareAtPrice: 14.5, markdown: { compareAtPrice: 14.5, percentOff: 30 }, currency: "KWD" }, t, "en");
    expect(model.price).toBe("KWD 10.120");
    expect(model.was).toBe("KWD 14.500");
    expect(model.unavailable).toBe(false);
  });

  it("shows no price when the currency is not known, never AED", () => {
    const model = toSapilCardModel({ ...berry, currency: null }, t, "en");
    expect(model.price).toBe("Unavailable");
    expect(model.was).toBeUndefined();
    expect(model.unavailable).toBe(true);
  });
});
