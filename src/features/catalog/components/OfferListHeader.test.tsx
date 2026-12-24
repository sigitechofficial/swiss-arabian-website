import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// O5: the top of an offer's product list, under the market prefix, in the page's language.
vi.mock("next/navigation", () => ({ usePathname: () => "/~URD1/products" }));

import { OfferListHeader, offerListBanner } from "./OfferListHeader";

const offer = { campaignCode: "HOME50", publicTitle: "Home fragrances 50% off", shortMessage: "On candles and diffusers.", badge: "50% off", endsAt: null };

describe("OfferListHeader (O5)", () => {
  afterEach(cleanup);

  it("shows nothing of its own and keeps the list out of search engines (the banner says the offer)", () => {
    const { container } = render(<OfferListHeader offer={offer} />);
    // Azure dev 2026-12-23: no strip above the breadcrumb; the badge and the link are in the banner.
    expect(screen.queryByText("50% off")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector("[data-offer-list='HOME50']")).not.toBeNull();
    expect(container.ownerDocument.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, follow");
  });

  it("puts the badge above the title and the way back to every fragrance under the message", () => {
    expect(offerListBanner(offer, "Browse all fragrances")).toEqual({
      title: "Home fragrances 50% off",
      description: "On candles and diffusers.",
      eyebrow: "50% off",
      action: { href: "/products", label: "Browse all fragrances" },
    });
  });

  it("leaves the badge out when it repeats the title", () => {
    expect(offerListBanner({ ...offer, publicTitle: "20% off", badge: "20% OFF" }, "Browse all").eyebrow).toBeNull();
  });
});
