import { describe, expect, it } from "vitest";
import { offerIcon } from "./offerVoucher";
import type { DiscoveryOffer } from "../types/discovery";

const offer = (mechanic: string, extra: Partial<DiscoveryOffer> = {}): DiscoveryOffer =>
  ({
    campaignId: "c",
    campaignCode: "C",
    mechanic,
    publicTitle: "",
    badge: "",
    shortMessage: "",
    benefitSummary: "",
    qualificationSummary: "",
    activationType: "AUTOMATIC",
    presentationState: "",
    shopOfferAvailable: false,
    shopOfferPath: null,
    detailsAvailable: false,
    marketCode: "UAE",
    currencyCode: "AED",
    endsAt: null,
    groups: [],
    lines: [],
    details: { whatYouGet: "", howToQualify: "", restrictions: [], ctaLabel: null },
    ...extra,
  }) as DiscoveryOffer;

describe("each kind of offer gets its own label and icon (tester 2026-12-13)", () => {
  it.each([
    ["TIERED_SPEND", "tiers"],
    ["GWP", "gift"],
    ["SET_BUNDLE", "bundle"],
    ["BUNDLE", "bundle"],
    ["FREE_SHIPPING", "delivery"],
    ["SHIPPING_DISCOUNT", "delivery"],
    ["BUY_X_GET_Y", "tag"],
    ["PRODUCT_DISCOUNT", "tag"],
    ["ORDER_DISCOUNT", "tag"],
  ])("%s → %s", (mechanic, icon) => {
    expect(offerIcon(offer(mechanic))).toBe(icon);
  });

  it("a spend ladder is never pay-later", () => {
    expect(offerIcon(offer("TIERED_SPEND", { publicTitle: "Spend more, save more" }))).toBe("tiers");
  });

  it("a code the shopper types says code, whatever it gives", () => {
    expect(offerIcon(offer("ORDER_DISCOUNT", { activationType: "COUPON" }))).toBe("code");
    expect(offerIcon(offer("GWP", { activationType: "COUPON" }))).toBe("code");
  });

  it("pay later stays pay later", () => {
    expect(offerIcon(offer("ORDER_DISCOUNT", { badge: "Pay later with Tabby" }))).toBe("clock");
  });
});
