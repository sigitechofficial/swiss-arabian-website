import { describe, expect, it } from "vitest";
import { readPromotionDiscovery } from "../types/discovery";
import { mapDiscoveryOffers } from "./offerVoucher";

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

  it("leaves it out for an offer with no end date, or when no clock is given", () => {
    expect(mapDiscoveryOffers(offer(null), t, { timeZone: "Asia/Dubai", locale: "en" })[0].ends).toBeUndefined();
    expect(mapDiscoveryOffers(offer("2026-12-07T21:30:00.000Z"), t)[0].ends).toBeUndefined();
  });
});
