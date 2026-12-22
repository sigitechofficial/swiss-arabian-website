import { describe, expect, it } from "vitest";
import { PAGE_KEYS, buildPageDesigns, chooseDesign } from "./pageDesigns.core";

describe("page designs (Design 1, Design 2, …)", () => {
  it("reports every page with Design 1, and only designs the brand's build carries", () => {
    const designs = buildPageDesigns("swiss-arabian");
    expect(Object.keys(designs).sort()).toEqual([...PAGE_KEYS].sort());
    for (const list of Object.values(designs)) expect(list[0]).toBe(1);
    expect(buildPageDesigns("unknown-brand").contact).toEqual([1]);
  });

  it("shows the admin's choice only when the build carries it, else Design 1", () => {
    const carried = { contact: [1, 2], faq: [1] };
    expect(chooseDesign("contact", { contact: 2 }, carried)).toBe(2);
    expect(chooseDesign("faq", { faq: 2 }, carried)).toBe(1);
    expect(chooseDesign("contact", {}, carried)).toBe(1);
    expect(chooseDesign("our-story", { "our-story": 2 }, carried)).toBe(1);
  });
});
