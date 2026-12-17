import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  cardImg,
  cardImgSwap,
  cardMedia,
  cardMediaInset,
  gridCard,
  productCard,
  stripCard,
  trendCard,
  trendImg,
  trendMedia,
  withHoverPicture,
} from "./productCard";

/**
 * C61: the white hover layer (the second picture fading in) was on every card, so cards with one
 * picture, Recently viewed, and cards whose second picture had not loaded went white on hover.
 */
describe("hover picture layer (C61)", () => {
  it("no card style carries the layer by itself", () => {
    for (const card of [productCard, gridCard, stripCard, trendCard]) {
      expect(card).not.toContain("before:bg-white");
    }
  });

  it("a card gets it only once its hover picture has loaded", () => {
    expect(withHoverPicture(productCard, false)).toBe(productCard);
    expect(withHoverPicture(productCard, true)).toContain("before:bg-white");
    expect(withHoverPicture(trendCard, true)).toContain("hover:before:opacity-100");
  });
});

describe("the design's gradient behind product photos", () => {
  it("tiles show the brand's gradient, over white where a brand has none", () => {
    for (const tile of [cardMedia, cardMediaInset]) {
      expect(tile).toContain("bg-white bg-[image:var(--tile-product,none)]");
    }
    expect(trendMedia).toContain("bg-white bg-[image:var(--tile-trend,none)]");
  });

  it("every photo is multiplied inside its own tile, so its white background never covers the gradient", () => {
    for (const photo of [cardImg, cardImgSwap, trendImg]) {
      expect(photo).toContain("mix-blend-multiply");
      expect(photo).not.toContain("bg-white");
    }
    for (const tile of [cardMedia, cardMediaInset, trendMedia]) expect(tile).toMatch(/\bisolate\b/);
  });

  it("the hover picture keeps its tile's gradient", () => {
    expect(withHoverPicture(productCard, true)).toContain(
      "var(--ingredients-bg),var(--tile-ground,var(--tile-product,none))",
    );
    expect(withHoverPicture(productCard, true)).toContain("before:bg-blend-multiply");
    expect(trendCard).toContain("[--tile-ground:var(--tile-trend)]");
  });

  it("the gradients are Swiss Arabian's only", () => {
    const tokens = (brand: string) =>
      readFileSync(path.join(__dirname, "..", "brands", brand, "root-tokens.css"), "utf8");
    expect(tokens("swiss-arabian")).toMatch(/--tile-product: linear-gradient/);
    expect(tokens("swiss-arabian")).toMatch(/--tile-trend: linear-gradient/);
    expect(tokens("sapil")).not.toContain("--tile-");
  });

  it("every card keeps its labels and heart in its own layer, under a page's docked bar", () => {
    for (const card of [productCard, gridCard, stripCard, trendCard]) {
      expect(card.split(" ")).toContain("isolate");
    }
  });
});
