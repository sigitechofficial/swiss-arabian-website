import { describe, expect, it } from "vitest";
import { badgeForProduct, offerLineForCard, readPromotionDiscovery } from "./discovery";

describe("product card offer line (G205)", () => {
  const discovery = readPromotionDiscovery({
    productBadges: [
      { productId: "trio", campaignCode: "TRIO", badge: "Buy 3, 15% off", percent: 15, publicTitle: "Any 3 oils" },
      { productId: "gift", campaignCode: "B2G1", badge: "Buy 2, get 1 free", percent: null, publicTitle: "B2G1" },
      { productId: "odd", campaignCode: "ODD", badge: "Saving", percent: "x", publicTitle: "" },
    ],
  });

  it("reads the line, its percentage and title", () => {
    expect(badgeForProduct(discovery, "trio")).toEqual({ badge: "Buy 3, 15% off", title: "Any 3 oils", percent: 15 });
    expect(badgeForProduct(discovery, "gift")?.percent).toBeNull();
    expect(badgeForProduct(discovery, "odd")?.percent).toBeNull();
  });

  it("never puts a second, different percentage on a card on sale", () => {
    const trio = badgeForProduct(discovery, "trio");
    expect(offerLineForCard(trio, 0)).toBe(trio);
    expect(offerLineForCard(trio, 15)).toBe(trio);
    expect(offerLineForCard(trio, 10)).toBeNull();
    const gift = badgeForProduct(discovery, "gift");
    expect(offerLineForCard(gift, 10)).toBe(gift);
    expect(offerLineForCard(null, 0)).toBeNull();
    expect(offerLineForCard({ badge: "  ", percent: null }, 0)).toBeNull();
  });
});

describe("promotion discovery reader", () => {
  it("keeps server copy and ignores internal fields", () => {
    const discovery = readPromotionDiscovery({
      entryLabel: "Exclusive offers · 2 available",
      marketCode: "URD1",
      offers: [
        {
          campaignId: "1",
          campaignCode: "SET25",
          mechanic: "SET_BUNDLE",
          publicTitle: "Complete the Set & Save 25%",
          badge: "Set & Save 25%",
          shortMessage: "Pick one qualifying item from each part of the set.",
          benefitSummary: "Save 25% when you complete the set.",
          qualificationSummary: "Choose Perfume, Deodorant.",
          shopOfferAvailable: true,
          shopOfferPath: "/offers/SET25",
          details: {
            whatYouGet: "25% off the pieces that complete the set.",
            howToQualify: "Add Perfume, Deodorant.",
            restrictions: ["The saving applies when the set is complete."],
            ctaLabel: "Build your set",
          },
          groups: [{ name: "Perfume", quantity: 1 }],
          targetType: "CATEGORY",
          stackingClass: "PRODUCT",
        },
      ],
      productBadges: [{ productId: "men", campaignCode: "SET25", badge: "Set & Save 25%", publicTitle: "Complete the Set & Save 25%" }],
    });
    expect(discovery.offers[0]?.publicTitle).toBe("Complete the Set & Save 25%");
    expect(discovery.offers[0]).not.toHaveProperty("targetType");
    expect(badgeForProduct(discovery, "men")?.badge).toBe("Set & Save 25%");
    expect(badgeForProduct(discovery, "other")).toBeNull();
    expect(discovery.offers[0]?.lines).toEqual([]);
  });

  it("keeps tile ladder lines and drops blanks", () => {
    const discovery = readPromotionDiscovery({
      tiles: [
        {
          campaignCode: "LADDER",
          publicTitle: "Spend more, save more",
          mechanic: "TIERED_SPEND",
          lines: ["Spend AED 300, save 10%.", " ", "Spend AED 500, save 15%."],
        },
      ],
    });
    expect(discovery.tiles[0]?.lines).toEqual([
      "Spend AED 300, save 10%.",
      "Spend AED 500, save 15%.",
    ]);
    expect(JSON.stringify(discovery.tiles)).not.toMatch(/targetType|Customers also bought/);
  });
});