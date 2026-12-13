import { describe, expect, it } from "vitest";
import { englishTranslator } from "@/lib/i18n/messages";
import { readPromotionDiscovery, type DiscoveryOffer } from "../types/discovery";
import { mapDiscoveryOffers, offerStamp } from "./offerVoucher";

function offer(overrides: Partial<DiscoveryOffer>): DiscoveryOffer {
  return {
    campaignId: overrides.campaignCode ?? "OFFER",
    campaignCode: "OFFER",
    mechanic: "PRODUCT_DISCOUNT",
    publicTitle: "Offer",
    badge: "Saving",
    shortMessage: "",
    benefitSummary: "",
    qualificationSummary: "",
    activationType: "AUTOMATIC",
    endsAt: null,
    presentationState: "AVAILABLE",
    shopOfferAvailable: false,
    shopOfferPath: null,
    destination: { kind: "none", path: null },
    detailsAvailable: true,
    marketCode: "URD1",
    currencyCode: "AED",
    groups: [],
    lines: [],
    details: { whatYouGet: "", howToQualify: "", restrictions: [], ctaLabel: null },
    ...overrides,
  };
}

const stampOf = (offers: DiscoveryOffer[]) =>
  offerStamp(mapDiscoveryOffers(offers, englishTranslator));

describe("offer stamp (UAE-G208)", () => {
  it("shows one offer's percentage without 'up to'", () => {
    expect(stampOf([offer({ campaignCode: "A", percentOff: "1", badge: "1% off" })])).toEqual({
      percent: "1",
      upTo: false,
    });
  });

  it("says 'up to' the largest percentage when there is a range", () => {
    expect(
      stampOf([
        offer({ campaignCode: "A", percentOff: "10" }),
        offer({ campaignCode: "B", percentOff: "40" }),
        offer({ campaignCode: "C", mechanic: "FREE_SHIPPING", percentOff: null }),
      ]),
    ).toEqual({ percent: "40", upTo: true });
    expect(
      stampOf([offer({ campaignCode: "L", mechanic: "TIERED_SPEND", percentOff: "15" })]),
    ).toEqual({ percent: "15", upTo: true });
  });

  it("reads the server's number, never a percentage in the wording", () => {
    // A bundle whose wording has a number the server did not give as a percentage.
    expect(
      stampOf([
        offer({
          campaignCode: "SET",
          mechanic: "SET_BUNDLE",
          badge: "Save 0% on the bundle",
          publicTitle: "Complete the bundle and save 0%",
          percentOff: null,
        }),
      ]),
    ).toBeNull();
  });

  it("counts the offers when none is a percentage, and never shows 0%", () => {
    expect(
      stampOf([
        offer({ campaignCode: "GIFT", mechanic: "GWP", percentOff: null }),
        offer({ campaignCode: "ZERO", percentOff: "0" }),
      ]),
    ).toBeNull();
    // An older server sends no percentOff.
    expect(stampOf([offer({ campaignCode: "OLD", badge: "40% off" })])).toBeNull();
  });

  it("keeps the server's percentOff when reading the discovery answer", () => {
    const read = readPromotionDiscovery({
      offers: [
        { ...offer({ campaignCode: "A" }), percentOff: "40" },
        { ...offer({ campaignCode: "B" }), percentOff: null },
      ],
    });
    expect(read.offers.map((row) => row.percentOff)).toEqual(["40", null]);
    expect(offerStamp(mapDiscoveryOffers(read.offers, englishTranslator))).toEqual({
      percent: "40",
      upTo: false,
    });
  });

  it("words the count stamp in the singular for one offer", () => {
    expect(englishTranslator("promo.offerWord", { count: 1 })).toBe("Offer");
    expect(englishTranslator("promo.offerWord", { count: 3 })).toBe("Offers");
    expect(englishTranslator("promo.upToPercentOff", { percent: "40" })).toBe("Up to 40% off");
  });
});
