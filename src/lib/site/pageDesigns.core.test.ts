import { describe, expect, it } from "vitest";
import { PAGE_KEYS, buildPageDesigns, chooseDesign, designPreviewAllowed } from "./pageDesigns.core";

describe("page designs (Design 1, Design 2, …)", () => {
  it("reports every page with Design 1, and only designs the brand's build carries", () => {
    const designs = buildPageDesigns("swiss-arabian");
    expect(Object.keys(designs).sort()).toEqual([...PAGE_KEYS].sort());
    for (const list of Object.values(designs)) expect(list[0]).toBe(1);
    expect(buildPageDesigns("unknown-brand").contact).toEqual([1]);
  });

  it("Sapil carries Design 2 of its v2 shop pages; Swiss Arabian keeps Design 1 there", () => {
    const sapil = buildPageDesigns("sapil");
    for (const key of ["collections", "products", "product", "side-cart", "bag", "checkout"] as const) {
      expect(sapil[key]).toEqual([1, 2]);
      expect(buildPageDesigns("swiss-arabian")[key]).toEqual([1]);
    }
  });

  it("shows the admin's choice only when the build carries it, else Design 1", () => {
    const carried = { contact: [1, 2], faq: [1] };
    expect(chooseDesign("contact", { contact: 2 }, carried)).toBe(2);
    expect(chooseDesign("faq", { faq: 2 }, carried)).toBe(1);
    expect(chooseDesign("contact", {}, carried)).toBe(1);
    expect(chooseDesign("our-story", { "our-story": 2 }, carried)).toBe(1);
  });

  it("?design=N previews a carried design on local and dev only, never one the build lacks", () => {
    const carried = { home: [1, 2], faq: [1] };
    expect(chooseDesign("home", {}, carried, 2)).toBe(2);
    expect(chooseDesign("home", { home: 2 }, carried, 1)).toBe(1);
    expect(chooseDesign("faq", {}, carried, 2)).toBe(1);
    expect(chooseDesign("home", { home: 2 }, carried, null)).toBe(2);
    expect(["local", "dev", "staging", "production"].map(designPreviewAllowed)).toEqual([true, true, false, false]);
  });
});
