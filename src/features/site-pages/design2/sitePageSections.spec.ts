import { describe, expect, it } from "vitest";
import { fillContentData } from "@/features/cms/utils/contentTokens";
import { parseD2Sections, withoutEmptiedParts } from "./sitePageSections";

const card = (id: string, title: string, body: string) => ({ id, title, body, mark: "plain" });
const sections = parseD2Sections({
  sections: [
    { id: "hero", type: "PAGE_HERO", config: { title: "Shipping", image: "/a.jpg" } },
    { id: "times", type: "INFO_CARDS", config: { items: [card("in", "Here", "Delivery in {deliveryDays} working days.")] } },
    {
      id: "charges",
      type: "INFO_CARDS",
      config: {
        items: [
          card("free", "Orders above {freeDeliveryThreshold}", "Free shipping."),
          card("fee", "Smaller orders", "Shipping is {deliveryFee}."),
          card("customs", "Customs and taxes", "Paid by you."),
        ],
      },
    },
    { id: "text", type: "POLICY_TEXT", config: { layout: "panel" } },
  ],
});
const shown = (values: Parameters<typeof fillContentData>[1]) =>
  withoutEmptiedParts(fillContentData(sections, values)).map((section) => [
    section.id,
    ...("items" in section.config ? section.config.items.map((item) => item.id) : []),
  ]);

describe("Design 2 cards that name a market value (BUG-041)", () => {
  it("a market without delivery values: no free shipping without its minimum, no card without its text", () => {
    expect(shown({})).toEqual([["hero"], ["charges", "customs"], ["text"]]);
  });

  it("a market with them keeps every card", () => {
    expect(shown({ deliveryDays: "3", freeDeliveryThreshold: "SAR 250", deliveryFee: "SAR 16" })).toEqual([
      ["hero"],
      ["times", "in"],
      ["charges", "free", "fee", "customs"],
      ["text"],
    ]);
  });
});
