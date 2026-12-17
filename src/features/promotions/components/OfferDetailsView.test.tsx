import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Owner, Azure dev 2026-12-14: the sale bar opened a spend-ladder offer as a bundle builder that
// never loaded. An offer with nothing to choose is explained instead.
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en", useShopHasOwnText: () => () => true }));
vi.mock("@/lib/storefront/MarketTimeZoneProvider", () => ({ useMarketTimeZone: () => "Asia/Dubai" }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

import { OfferDetailsView, offerHasPiecesToChoose } from "./OfferDetailsView";
import type { DiscoveryOffer } from "../types/discovery";

const ladder = {
  campaignCode: "TIER_SPEND",
  mechanic: "TIERED_SPEND",
  publicTitle: "Spend more save more",
  badge: "Spend more, save more",
  shortMessage: "Spend 200, save 5%. Spend 400, save 10%.",
  benefitSummary: "Spend 200, save 5%. Spend 400, save 10%.",
  qualificationSummary: "Counted on qualifying purchases.",
  endsAt: "2026-12-18T19:59:00.000Z",
  destination: { kind: "none", path: null },
  lines: ["Spend 200, save 5%.", "Spend 400, save 10%."],
  groups: [],
  details: { whatYouGet: "", howToQualify: "", restrictions: ["Not with other codes."], ctaLabel: null },
} as unknown as DiscoveryOffer;

describe("an offer with nothing to choose", () => {
  afterEach(cleanup);

  it("is explained: name, steps, end date, how to qualify, restrictions", () => {
    render(<OfferDetailsView offer={ladder} />);
    expect(screen.getByRole("heading", { level: 1, name: "Spend more save more" })).toBeTruthy();
    expect(screen.getByText("Spend 200, save 5%.")).toBeTruthy();
    expect(screen.getByText("Spend 400, save 10%.")).toBeTruthy();
    expect(screen.getByText(/promo\.endsOn/)).toBeTruthy();
    expect(screen.getByText("Counted on qualifying purchases.")).toBeTruthy();
    expect(screen.getByText("Not with other codes.")).toBeTruthy();
    // "What you get" only repeats the steps here, so it is said once.
    expect(screen.queryByText("promo.details.whatYouGet")).toBeNull();
  });

  it("sends the shopper to every product when the offer has no page of its own", () => {
    render(<OfferDetailsView offer={ladder} />);
    expect(screen.getByRole("link", { name: "nav.shopAll" }).getAttribute("href")).toBe("/products");
  });

  it("uses the offer's own destination when it has one", () => {
    const listed = {
      ...ladder,
      destination: { kind: "list", path: "/collections/gift-sets" },
      details: { ...ladder.details, ctaLabel: "Shop gift sets" },
    } as unknown as DiscoveryOffer;
    render(<OfferDetailsView offer={listed} />);
    // A list (its products, a collection) is "Shop the offer" on every surface; only an own page
    // uses the server's words (offerButtonLabel, 2026-12-18).
    expect(screen.getByRole("link", { name: "promo.shopOffer" }).getAttribute("href")).toBe("/collections/gift-sets");
  });

  it("keeps the bundle builder for offers with pieces to choose", () => {
    expect(offerHasPiecesToChoose([])).toBe(false);
    expect(offerHasPiecesToChoose(undefined)).toBe(false);
    expect(offerHasPiecesToChoose([{ id: "g1" }])).toBe(true);
  });
});
