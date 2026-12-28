import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogProduct } from "@/features/catalog/constants/catalogProducts";
import type { PdpOffer } from "../types/offerVoucher";

const state = vi.hoisted(() => ({ offers: [] as unknown[] }));
vi.mock("../hooks/usePromotionDiscovery", () => ({
  usePromotionDiscovery: () => ({ data: { offers: state.offers, productBadges: [] } }),
}));
vi.mock("../hooks/useOfferSpendProgress", () => ({ useOfferSpendProgress: () => ({ data: [] }) }));
vi.mock("../utils/offerVoucher", async (original) => ({
  ...(await original<typeof import("../utils/offerVoucher")>()),
  offersLedByProduct: (offers: unknown) => offers,
  mapDiscoveryOffers: (offers: unknown) => offers,
}));
import { OffersForYou } from "./OffersForYou";

const offer = (id: string, more: Partial<PdpOffer> = {}): PdpOffer => ({ id, tag: "Offer", icon: "tag", title: id, headline: id, short: id, ...more });

describe("the product page's offers box (owner, 2026-12-28)", () => {
  const open = vi.fn();
  const show = (offers: PdpOffer[]) => {
    state.offers = offers;
    render(<OffersForYou product={{ id: "p", sku: "S" } as CatalogProduct} quantity={1} open={false} onOpenChange={open} openerRef={createRef<HTMLElement>()} />);
    return screen.getByRole("button");
  };
  beforeEach(() => open.mockClear());

  it("counts several offers and does not list them", () => {
    const box = show([offer("30 off", { percentOff: 10 }), offer("Free gift"), offer("Spend more", { percentOff: 30, percentIsTop: true })]);
    expect(box).toHaveTextContent(/Up to\s*30%\s*Off\s*3 exclusive offers\s*View all offers/);
    expect(box).not.toHaveTextContent("Free gift");
    fireEvent.click(box);
    expect(open).toHaveBeenCalledWith(true);
  });

  it("names a single offer, with its icon when it is no percentage", () => {
    const box = show([offer("Free gift", { icon: "gift" })]);
    expect(box).toHaveTextContent(/^Offer for you\s*Free gift\s*View offer$/);
    expect(box.querySelectorAll("svg")).toHaveLength(2);
  });
});
