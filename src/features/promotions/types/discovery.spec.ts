import { describe, expect, it } from "vitest";
import { badgeForProduct, cardOfferFor, offerEndDay, offerLineForCard, promoPriceForProduct, readPromotionDiscovery } from "./discovery";

describe("product card offer line (G205)", () => {
  const discovery = readPromotionDiscovery({
    productBadges: [
      { productId: "trio", campaignCode: "TRIO", badge: "Buy 3, 15% off", percent: 15, publicTitle: "Any 3 oils" },
      { productId: "gift", campaignCode: "B2G1", badge: "Buy 2, get 1 free", percent: null, publicTitle: "B2G1" },
      { productId: "odd", campaignCode: "ODD", badge: "Saving", percent: "x", publicTitle: "" },
    ],
  });

  it("reads the line, its percentage and title", () => {
    expect(badgeForProduct(discovery, "trio")).toEqual({
      badge: "Buy 3, 15% off",
      // An older server sends no style: the line under the price.
      style: "LINE",
      corner: "START",
      title: "Any 3 oils",
      percent: 15,
      promoPrice: null,
    });
    expect(badgeForProduct(discovery, "gift")?.percent).toBeNull();
    expect(badgeForProduct(discovery, "odd")?.percent).toBeNull();
  });

  it("never puts a second, different percentage on a card on sale", () => {
    const trio = badgeForProduct(discovery, "trio");
    expect(offerLineForCard(trio, null)).toBe(trio);
    expect(offerLineForCard(trio, { percentOff: 15 })).toBe(trio);
    expect(offerLineForCard(trio, { percentOff: 10 })).toBeNull();
    const gift = badgeForProduct(discovery, "gift");
    expect(offerLineForCard(gift, { percentOff: 10 })).toBe(gift);
    expect(offerLineForCard(null, null)).toBeNull();
    expect(offerLineForCard({ badge: "  ", percent: null }, null)).toBeNull();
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
describe("offer end dates (UAE-G103)", () => {
  const raw = (endsAt: unknown, timeZone: unknown) => ({
    timeZone,
    offers: [{ campaignCode: "EID", publicTitle: "Eid offer", endsAt }],
  });

  it("reads the end and the market clock; a bad value is no end", () => {
    const read = readPromotionDiscovery(raw("2026-12-07T19:59:00.000Z", "Asia/Dubai"));
    expect(read.offers[0]?.endsAt).toBe("2026-12-07T19:59:00.000Z");
    expect(read.timeZone).toBe("Asia/Dubai");
    const bad = readPromotionDiscovery(raw("soon", "Mars/Olympus"));
    expect(bad.offers[0]?.endsAt).toBeNull();
    expect(bad.timeZone).toBeNull();
  });

  it("names the last day in the market's clock, not the browser's", () => {
    // 21:30 UTC on 7 December is already 8 December in Dubai (UTC+4).
    expect(offerEndDay("2026-12-07T21:30:00.000Z", "Asia/Dubai", "en")).toBe("8 December");
    expect(offerEndDay("2026-12-07T21:30:00.000Z", "UTC", "en")).toBe("7 December");
    expect(offerEndDay(null, "Asia/Dubai", "en")).toBeNull();
  });
});

describe("promo price on cards and the product page (C5 final)", () => {
  const discovery = readPromotionDiscovery({
    productBadges: [
      { productId: "dukhoon", campaignCode: "SALE30", badge: "30% off", percent: 30, publicTitle: "Sale", promoPrice: "80.50" },
      { productId: "plain", campaignCode: "SALE30", badge: "", percent: null, publicTitle: "Sale", promoPrice: "70.00" },
    ],
    productPromoPrices: [
      { productId: "dukhoon", price: "115.00", promoPrice: "80.50", campaignId: "c1", campaignCode: "SALE30" },
      { productId: "wajd", price: "325.00", promoPrice: null, campaignId: null, campaignCode: null },
    ],
  });

  it("reads the promo price per product, null when the server says none", () => {
    expect(promoPriceForProduct(discovery, "dukhoon")).toBe(80.5);
    expect(promoPriceForProduct(discovery, "wajd")).toBeNull();
    expect(promoPriceForProduct(discovery, "plain")).toBe(70);
    expect(promoPriceForProduct(discovery, "missing")).toBeNull();
  });

  it("an empty badge with a promo price gives no card line", () => {
    const plain = badgeForProduct(discovery, "plain");
    expect(plain?.badge).toBe("");
    expect(plain?.promoPrice).toBe(70);
    expect(offerLineForCard(plain, null)).toBeNull();
  });

  it("card offer facts for any card list (search, related rows, bag suggestions; gap 37)", () => {
    expect(cardOfferFor(discovery, "dukhoon")).toEqual({ promotionBadge: "30% off", promotionLabel: "Sale", promotionPercent: 30, promotionStyle: "LINE", promotionCorner: "START" });
    expect(cardOfferFor(discovery, "plain")).toEqual({ promotionBadge: null, promotionLabel: "Sale", promotionPercent: null, promotionStyle: "LINE", promotionCorner: "START" });
    expect(cardOfferFor(discovery, "wajd")).toEqual({ promotionBadge: null, promotionLabel: null, promotionPercent: null, promotionStyle: "LINE", promotionCorner: "START" });
    expect(cardOfferFor(null, "dukhoon")).toEqual({ promotionBadge: null, promotionLabel: null, promotionPercent: null, promotionStyle: "LINE", promotionCorner: "START" });
    // The admin's choice travels to the card.
    expect(
      cardOfferFor(
        readPromotionDiscovery({ productBadges: [{ productId: "t", campaignCode: "T", badge: "Sale", percent: null, publicTitle: "T", cardStyle: "TAG" }] }),
        "t",
      ).promotionStyle,
    ).toBe("TAG");
  });

  it("C8: a tier badge is shown as the server wrote it", () => {
    const tiers = readPromotionDiscovery({
      productBadges: [{ productId: "p", campaignCode: "TIERS", badge: "Buy 3, 15% off · Buy 4, 20% off", percent: 20, publicTitle: "Tiers" }],
    });
    expect(cardOfferFor(tiers, "p").promotionBadge).toBe("Buy 3, 15% off · Buy 4, 20% off");
  });

  it("older servers send no promo prices", () => {
    expect(readPromotionDiscovery({}).productPromoPrices).toEqual([]);
  });
});
