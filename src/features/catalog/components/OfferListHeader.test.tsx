import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// O5: the top of an offer's product list, under the market prefix, in the page's language.
vi.mock("next/navigation", () => ({ usePathname: () => "/~URD1/products" }));

import { OfferListHeader } from "./OfferListHeader";

const offer = { campaignCode: "HOME50", publicTitle: "Home fragrances 50% off", shortMessage: "On candles and diffusers.", badge: "50% off", endsAt: null };

describe("OfferListHeader (O5)", () => {
  afterEach(cleanup);

  it("names the offer's badge, links back to every fragrance and is not indexed (its title is the listing's banner)", () => {
    const { container } = render(<OfferListHeader offer={offer} />);
    expect(screen.getByText("50% off")).toBeInTheDocument();
    // One heading on the page: the listing's banner carries the offer's title (local run 2026-12-13).
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByRole("link", { name: "Browse all fragrances" }).getAttribute("href")).toMatch(/\/products$/);
    expect(container.ownerDocument.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, follow");
  });

});
