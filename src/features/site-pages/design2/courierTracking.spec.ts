import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/seo/serverMarket", () => ({ loadServerMarkets: vi.fn() }));

import { loadServerMarkets } from "@/lib/seo/serverMarket";
import { linksToCourierPage, marketTrackingCouriers, withoutCourierLinks } from "./courierTracking";
import type { D2Section } from "./sitePageSections";

const linkCards = (urls: string[]): D2Section =>
  ({
    id: "links",
    type: "LINK_CARDS",
    config: {
      eyebrow: null,
      heading: "Other ways to find it",
      intro: null,
      numeral: null,
      style: "list",
      items: urls.map((url, i) => ({ id: `i${i}`, title: url, body: null, linkLabel: null, link: { type: "INTERNAL_PATH", url } })),
    },
  }) as D2Section;
const hero = { id: "hero", type: "PAGE_HERO", config: { eyebrow: null, title: "Track", intro: null, image: "/a.jpg", mobileImage: null, imageAlt: null } } as D2Section;

describe("Track with courier links", () => {
  it("finds a link to the courier page", () => {
    expect(linksToCourierPage([hero, linkCards(["/track-with-courier", "/contact"])])).toBe(true);
    expect(linksToCourierPage([hero, linkCards(["/contact"])])).toBe(false);
  });

  it("leaves out only the courier link, and a list it empties", () => {
    const out = withoutCourierLinks([hero, linkCards(["/track-with-courier", "/contact"])]);
    expect(out).toHaveLength(2);
    const list = out[1];
    expect(list.type === "LINK_CARDS" && list.config.items.map((item) => item.title)).toEqual(["/contact"]);
    expect(withoutCourierLinks([hero, linkCards(["/track-with-courier"])])).toEqual([hero]);
    const untouched = [hero, linkCards(["/contact"])];
    expect(withoutCourierLinks(untouched)).toEqual(untouched);
  });

  it("offers only the market's couriers that have a tracking address", async () => {
    vi.mocked(loadServerMarkets).mockResolvedValue({
      markets: [
        {
          zoneCode: "URD1",
          delivery: {
            couriers: [
              { partnerCode: "iq", name: "IQ Fulfillment", websiteUrl: null, trackingUrlTemplate: "https://track.example/?n={trackingNumber}" },
              { partnerCode: "smoke", name: "Smoke", websiteUrl: null, trackingUrlTemplate: null },
            ],
          },
        },
      ],
    } as never);
    expect(await marketTrackingCouriers("URD1")).toEqual([
      { partnerCode: "iq", name: "IQ Fulfillment", trackingUrlTemplate: "https://track.example/?n={trackingNumber}" },
    ]);
    expect(await marketTrackingCouriers("OTHER")).toEqual([]);
  });
});
