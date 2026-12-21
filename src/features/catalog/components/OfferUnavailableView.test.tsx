import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopLocaleProvider } from "@/lib/i18n/ShopLocaleProvider";
import { loadMessages } from "@/lib/i18n/messages";

// O5: an offer's product list that cannot list says why (Azure dev 2026-12-18: it said "This offer
// has ended." for a live offer, and for every other refusal).
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ usePathname: () => "/~URD1/products" }));
vi.mock("@/lib/i18n/useLocaleRouter", () => ({ useLocaleRouter: () => ({ replace }) }));
vi.mock("@/features/promotions/hooks/usePromotionDiscovery", () => ({
  usePromotionDiscovery: () => ({ data: { timeZone: "Asia/Dubai", tiles: [] } }),
}));

import { OfferUnavailableView } from "./OfferUnavailableView";

describe("OfferUnavailableView (O5)", () => {
  afterEach(() => {
    cleanup();
    replace.mockClear();
  });

  it("an ended offer says its name and the day it ended, in French too", async () => {
    render(
      <ShopLocaleProvider locale="fr" messages={await loadMessages("fr")}>
        <OfferUnavailableView
          unavailable={{ reason: "ENDED", publicTitle: "Soldes d’hiver", endsAt: "2026-12-18T20:00:00.000Z", path: null }}
        />
      </ShopLocaleProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Soldes d’hiver s’est terminée le 19 décembre/);
    expect(screen.getByRole("link", { name: "Voir tous les parfums" })).toBeInTheDocument();
  });

  it("an offer not offered here says so, never that it ended", () => {
    render(<OfferUnavailableView unavailable={{ reason: "NOT_IN_MARKET", publicTitle: null, endsAt: null, path: null }} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This offer isn't available in your market.");
  });

  it("an offer shopped elsewhere moves there", () => {
    render(<OfferUnavailableView unavailable={{ reason: "ELSEWHERE", publicTitle: "Any 3 minis", endsAt: null, path: "/offers/MINIS" }} />);
    expect(replace).toHaveBeenCalledWith("/offers/MINIS");
    expect(screen.queryByRole("link", { name: "Browse all fragrances" })).toBeNull();
  });
});
