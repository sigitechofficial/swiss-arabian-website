import { describe, expect, it } from "vitest";
import { readPromotionDiscovery } from "../types/discovery";
import { mapDiscoveryOffers, offersLedByProduct, ruleUnderName, spendProgressBar } from "./offerVoucher";

const t = ((key: string, values?: Record<string, unknown>) =>
  values?.date ? `${key}:${String(values.date)}` : key) as Parameters<typeof mapDiscoveryOffers>[1];

const offer = (endsAt: string | null) =>
  readPromotionDiscovery({
    offers: [{ campaignId: "c1", campaignCode: "EID-25", mechanic: "PERCENT", publicTitle: "Eid 25% off", endsAt }],
  }).offers;

describe("offer end date on the offer cards (UAE-G103)", () => {
  it("says the last day in the market's clock and page language", () => {
    const [card] = mapDiscoveryOffers(offer("2026-12-07T21:30:00.000Z"), t, { timeZone: "Asia/Dubai", locale: "en" });
    expect(card.ends).toBe("promo.endsOn:8 December");
  });

  it("a language without its own \"Ends {date}\" gets the English sentence with an English date, whole (B15-2)", () => {
    const at = "2026-12-17T21:30:00.000Z";
    const without = mapDiscoveryOffers(offer(at), t, { timeZone: "Asia/Dubai", locale: "ar", hasOwn: () => false });
    expect(without[0].ends).toBe("promo.endsOn:18 December");
    // A third language that has the sentence: its own date.
    const own = mapDiscoveryOffers(offer(at), t, { timeZone: "Asia/Dubai", locale: "fr", hasOwn: () => true });
    expect(own[0].ends).toBe("promo.endsOn:18 décembre");
  });

  it("leaves it out for an offer with no end date, or when no clock is given", () => {
    expect(mapDiscoveryOffers(offer(null), t, { timeZone: "Asia/Dubai", locale: "en" })[0].ends).toBeUndefined();
    expect(mapDiscoveryOffers(offer("2026-12-07T21:30:00.000Z"), t)[0].ends).toBeUndefined();
  });
});

describe("spend-goal bar from the server's numbers (UAE-G448)", () => {
  const tr = ((key: string, values?: Record<string, unknown>) =>
    values?.amount ? `${key}:${String(values.amount)}` : key) as Parameters<typeof mapDiscoveryOffers>[1];
  const fmt = (amount: number, currency: string) => `${currency} ${amount.toFixed(2)}`;
  const arabicSarOffer = readPromotionDiscovery({
    offers: [
      {
        campaignId: "c1",
        campaignCode: "GIFT-300",
        mechanic: "GWP",
        publicTitle: "هدية مجانية",
        shortMessage: "أنفق 300 ر.س. واحصل على هدية",
      },
    ],
  }).offers;

  it("draws the bar for a SAR offer worded in Arabic, measured on the bag", () => {
    const [card] = mapDiscoveryOffers(arabicSarOffer, tr, undefined, {
      progress: [
        {
          campaignCode: "GIFT-300",
          state: "IN_PROGRESS",
          currencyCode: "SAR",
          threshold: 300,
          spent: 250,
          remaining: 50,
          productCounts: true,
        },
      ],
      fmt,
    });
    expect(card.progress).toEqual({ value: 250, max: 300, label: `promo.toGo:SAR 50.00` });
  });

  it("never reads a goal from the wording when the server sent none", () => {
    const aed = readPromotionDiscovery({
      offers: [
        { campaignId: "c2", campaignCode: "SPEND", mechanic: "GWP", publicTitle: "Spend AED 300, get a gift", shortMessage: "Spend AED 300" },
      ],
    }).offers;
    expect(mapDiscoveryOffers(aed, tr, undefined, { progress: [], fmt })[0].progress).toBeUndefined();
  });

  it("does not call a reached goal unlocked when another condition is missing", () => {
    const [card] = mapDiscoveryOffers(arabicSarOffer, tr, undefined, {
      progress: [
        { campaignCode: "GIFT-300", state: "SPEND_MET", currencyCode: "SAR", threshold: 300, spent: 300, remaining: 0, productCounts: true },
      ],
      fmt,
    });
    expect(card.progress?.label).toBe("promo.spendGoalMet");
  });

  it("says when the product on the page does not count toward the goal", () => {
    const [card] = mapDiscoveryOffers(arabicSarOffer, tr, undefined, {
      progress: [
        { campaignCode: "GIFT-300", state: "IN_PROGRESS", currencyCode: "SAR", threshold: 300, spent: 0, remaining: 300, productCounts: false },
      ],
      fmt,
    });
    expect(card.progress?.label).toBe(`promo.toGoProductNotCounted:SAR 300.00`);
  });
});

describe("product page headline (gaps 2, 81)", () => {
  const { offers } = readPromotionDiscovery({
    offers: [
      { campaignId: "b", campaignCode: "BUNDLE_SET", mechanic: "SET_BUNDLE", publicTitle: "Shaghaf + Oud Set 20% Off" },
      { campaignId: "g", campaignCode: "GIFT", mechanic: "GWP", publicTitle: "Free EDGE" },
      { campaignId: "p", campaignCode: "PD_BUY_3", mechanic: "PRODUCT_DISCOUNT", publicTitle: "Buy 3 Get 15% Off" },
    ],
  });

  it("leads with the offer the server says covers this product", () => {
    const badges = [{ productId: "dukhoon", campaignCode: "pd_buy_3" }];
    expect(offersLedByProduct(offers, badges, "dukhoon").map((o) => o.campaignCode)).toEqual([
      "PD_BUY_3",
      "BUNDLE_SET",
      "GIFT",
    ]);
  });

  it("keeps the server's order without a badge for this product", () => {
    const badges = [{ productId: "other", campaignCode: "PD_BUY_3" }];
    expect(offersLedByProduct(offers, badges, "dukhoon")).toBe(offers);
    expect(offersLedByProduct(offers, [], "dukhoon")).toBe(offers);
  });
});

describe("a code offer's voucher says how to use the code (UAE-G197)", () => {
  const read = (activationType: string, howToQualify: string) =>
    readPromotionDiscovery({
      offers: [
        {
          campaignId: "c1",
          campaignCode: "WINTER",
          mechanic: "PERCENT",
          publicTitle: "Winter",
          badge: "20% off with code WINTER10",
          shortMessage: "20% off every piece.",
          activationType,
          details: { howToQualify, whatYouGet: "20% off every piece." },
        },
      ],
    }).offers;

  it("leads with the server's code line", () => {
    const [card] = mapDiscoveryOffers(read("COUPON", "Enter code WINTER10 at checkout. Add any piece."), t);
    expect(card.text).toBe("Enter code WINTER10 at checkout. Add any piece.");
  });

  it("keeps the offer's own line for an automatic offer", () => {
    const [card] = mapDiscoveryOffers(read("AUTOMATIC", "Add any piece."), t);
    expect(card.text).toBe("20% off every piece.");
  });
});

describe("\"Offer unlocked\" is the bag's own state, not the bag plus this product (tester 2026-12-13)", () => {
  const tr = ((key: string) => key) as Parameters<typeof spendProgressBar>[1];
  const fmt = (amount: number, currency: string) => `${currency} ${amount}`;
  const row = (bagState?: "UNLOCKED" | "IN_PROGRESS" | "SPEND_MET") => ({
    campaignCode: "GIFT250",
    state: "UNLOCKED" as const,
    currencyCode: "AED",
    threshold: 250,
    spent: 250,
    remaining: 0,
    productCounts: true,
    ...(bagState ? { bagState } : {}),
  });

  it("the bag alone below the goal: adding this product unlocks it", () => {
    expect(spendProgressBar(row("IN_PROGRESS"), tr, fmt).label).toBe("promo.unlocksWithThis");
    expect(spendProgressBar(row("SPEND_MET"), tr, fmt).label).toBe("promo.unlocksWithThis");
  });

  it("the bag already there: unlocked; an older server without bagState keeps its word", () => {
    expect(spendProgressBar(row("UNLOCKED"), tr, fmt).label).toBe("promo.unlocked");
    expect(spendProgressBar(row(), tr, fmt).label).toBe("promo.unlocked");
  });

  it("the bar shows the bag's own part and what this product adds, not a full bar (B13-10)", () => {
    const bar = spendProgressBar({ ...row("IN_PROGRESS"), bagSpent: 240 }, tr, fmt);
    expect(bar).toEqual({ value: 240, max: 250, label: "promo.unlocksWithThis", withProduct: 250 });
    // The bag already there: one solid bar.
    expect(spendProgressBar({ ...row("UNLOCKED"), bagSpent: 250 }, tr, fmt)).not.toHaveProperty("withProduct");
    // An older server without the bag's amount: the bar as before.
    expect(spendProgressBar(row("IN_PROGRESS"), tr, fmt)).toEqual({ value: 250, max: 250, label: "promo.unlocksWithThis" });
  });
});

describe("what limits an offer (723)", () => {
  const [limited] = readPromotionDiscovery({
    offers: [
      {
        campaignId: "c1",
        campaignCode: "THREE",
        mechanic: "PRODUCT_DISCOUNT",
        publicTitle: "Buy 3, 15% off",
        badge: "Buy 3, 15% off",
        details: { howToQualify: "Add any piece.", restrictions: ["Up to 3 pieces per order get the saving, the most expensive first."] },
      },
    ],
  }).offers;

  it("stands behind how to get it, never in the short name on the card", () => {
    const [card] = mapDiscoveryOffers([limited], t);
    expect(card.text).toBe("Add any piece. Up to 3 pieces per order get the saving, the most expensive first.");
    expect(card.short).toBe("Buy 3, 15% off");
  });

  it("the sentence under the title names the minimum, also when the first one repeats the title (744)", () => {
    const three = {
      ...limited,
      shortMessage: "Buy 3 or more: 15% off every piece.",
      details: { ...limited.details, whatYouGet: "Buy 3 or more: 15% off every piece.", howToQualify: "Buy 3 or more. On every piece." },
    };
    expect(mapDiscoveryOffers([three], t)[0].text).toBe(
      "Buy 3 or more. On every piece. Up to 3 pieces per order get the saving, the most expensive first.",
    );
    // A title typed by staff that says something else: the whole sentence.
    expect(mapDiscoveryOffers([{ ...three, badge: "Weekend", publicTitle: "Weekend" }], t)[0].text).toMatch(/^Buy 3 or more: 15% off every piece\./);
  });

  it("an offer without a limit reads as before", () => {
    const free = { ...limited, details: { ...limited.details, restrictions: [] } };
    expect(mapDiscoveryOffers([free], t)[0].text).toBe("Add any piece.");
  });
});

describe("the offer's rule under a name typed by staff (744)", () => {
  it("is named when the name does not say it, once", () => {
    expect(ruleUnderName({ headline: "Weekend", short: "Buy 3, 15% off" })).toBe("Buy 3, 15% off");
    expect(ruleUnderName({ headline: "Buy 3, 15% off", short: "Buy 3, 15% off" })).toBeNull();
    expect(ruleUnderName({ title: "Weekend" })).toBeNull();
  });
});
