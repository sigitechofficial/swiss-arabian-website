import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const subs = vi.hoisted(() => ({ on: true }));

vi.mock("@/features/merchandising", () => ({ useShopableVideo: () => ({ slides: [], isReady: true }) }));
vi.mock("@/lib/brand/features", () => ({ brandFeatureEnabled: () => subs.on }));
vi.mock("@/features/subscriptions/hooks/useSubscriptionContext", () => ({
  useSubscriptionSettings: () => ({ status: "ready", settings: { enabled: true }, market: { zoneCode: "UAE" } }),
}));
vi.mock("@/lib/api/queryHooks", () => ({
  useApiQuery: () => ({
    isSuccess: true,
    data: [
      {
        planCode: "MONTHLY",
        name: "Monthly box",
        description: "One bottle a month",
        currencyCode: "AED",
        intervalUnit: "MONTH",
        highlights: ["Free delivery"],
        boxContents: null,
      },
    ],
  }),
}));
vi.mock("@/features/subscriptions/utils/subscriptionRules", () => ({
  subscriptionPriceLines: () => ({ available: true, totalAmount: 99 }),
}));

import { HomeV2More } from "./HomeV2More";

describe("HomeV2More (v2 landing sections from the admin)", () => {
  it("draws the admin's reviews with name, product link and verified mark", () => {
    render(
      <HomeV2More
        sections={[]}
        more={[
          {
            kind: "reviews",
            id: "r",
            data: { heading: "Loved by you", items: [{ id: "1", body: "Lasts all day", reviewerName: "Sara", rating: 5, verifiedBuyer: true, productLabel: "Musk to Dawn", productSlug: "musk-to-dawn" }] },
          },
        ]}
      />,
    );
    expect(screen.getByText("Loved by you")).toBeTruthy();
    expect(document.querySelector("#reviews blockquote")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Lasts all day");
    expect(screen.getByText("Sara")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Musk to Dawn" }).getAttribute("href")).toContain("/products/musk-to-dawn");
  });

  it("draws the brand story and the market's live plans; no videos section without films", () => {
    const { container } = render(
      <HomeV2More
        sections={[]}
        more={[
          { kind: "reels", id: "v", data: {} },
          { kind: "about", id: "a", data: { heading: "Made in the UAE", paragraphs: ["Bold and playful."] } },
          { kind: "plans", id: "p", data: { heading: "Subscribe" } },
        ]}
      />,
    );
    expect(container.querySelector("#reels")).toBeNull();
    expect(screen.getByRole("heading", { name: "Made in the UAE" })).toBeTruthy();
    expect(screen.getByText("Bold and playful.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Monthly box" })).toBeTruthy();
    expect(container.querySelector('#plans a')?.getAttribute("href")).toContain("/subscriptions/MONTHLY");
  });

  it("shows no plans where the brand does not sell subscriptions", () => {
    subs.on = false;
    const { container } = render(<HomeV2More sections={[]} more={[{ kind: "plans", id: "p", data: {} }]} />);
    expect(container.querySelector("#plans")).toBeNull();
    subs.on = true;
  });
});
