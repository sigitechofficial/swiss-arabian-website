import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";
import type { PdpOffer } from "@/features/promotions/types/offerVoucher";

const offers: PdpOffer[] = [
  { id: "gift", tag: "Gift", icon: "gift", title: "Free gift", text: "A gift added to your order.", featured: true, percentOff: 15, percentIsTop: true },
  { id: "later", tag: "Pay later", icon: "clock", title: "Spend more, save more" },
  // A kind the sheet has no colour for yet: it still gets a chip and an icon.
  { id: "new", tag: "Offer", icon: "unknown-kind" as PdpOffer["icon"], title: "Something new" },
];

vi.mock("@/features/promotions/hooks/usePromotionDiscovery", () => ({
  usePromotionDiscovery: () => ({ data: { offers: [{ id: "x" }] } }),
}));
vi.mock("@/features/promotions/hooks/useOfferSpendProgress", () => ({
  useOfferSpendProgress: () => ({ data: [] }),
}));
vi.mock("@/lib/storefront/MarketTimeZoneProvider", () => ({ useMarketTimeZone: () => "Asia/Dubai" }));
vi.mock("@/features/promotions/utils/offerVoucher", async (load) => {
  const real = await load<typeof import("@/features/promotions/utils/offerVoucher")>();
  return { ...real, mapDiscoveryOffers: () => offers, offersLedByProduct: (rows: PdpOffer[]) => rows };
});

import { PdpOffers } from "./PdpOffers";

async function open(id = "p1") {
  const product = { id, sku: "SPD-NVO", title: "Naughty Vanilla Oud" } as never;
  const messages = await loadSapilMessages("en");
  render(
    <SapilCopyProvider messages={messages}>
      <PdpOffers product={product} quantity={1} />
    </SapilCopyProvider>,
  );
  const entry = document.querySelector<HTMLButtonElement>('button[data-sapil="offers"]');
  if (!entry) throw new Error("no entry card");
  const entryStamp = entry.querySelector("b")?.textContent;
  fireEvent.click(entry);
  return { dialog: await screen.findByRole("dialog"), entryStamp };
}

describe("Sapil Ways to save sheet (owner 2026-12-13)", () => {
  it("carries the entry card's stamp in its header", async () => {
    const { dialog, entryStamp } = await open();
    expect(entryStamp).toBe("15%");
    expect(within(dialog).getByText("15%")).toBeTruthy();
  });

  it("gives every row an icon chip, unknown kinds included", async () => {
    const { dialog } = await open();
    const rows = within(dialog).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      const chip = row.querySelector("span[aria-hidden='true']");
      expect(chip?.className).toMatch(/bg-sapil-p-/);
      expect(chip?.querySelector("svg")).not.toBeNull();
    }
  });

  it("rises in the first time only: reopening the sheet does not replay it", async () => {
    const first = await open("p-replay");
    expect(within(first.dialog).getAllByRole("listitem")[0].className).toContain("offer-row");
    fireEvent.keyDown(first.dialog, { key: "Escape" });
    document.body.innerHTML = "";
    const again = await open("p-replay");
    expect(within(again.dialog).getAllByRole("listitem")[0].className).not.toContain("offer-row");
  });
});
