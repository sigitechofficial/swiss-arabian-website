import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/features/loyalty/components/EarnPreviewNote", () => ({ EarnPreviewNote: () => null }));
vi.mock("@/features/loyalty/hooks/useEarnPreview", () => ({ useProductEarnPreview: () => ({ preview: null }) }));
vi.mock("@/features/promotions/components/OffersForYou", () => ({ OffersForYou: () => <div data-testid="offers" /> }));
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => ({
  useProductDisplayPrice: () => ({ now: 240, currency: "AED" }),
}));
vi.mock("@/features/stores/components/SaInStoreAvailability", () => ({ SaInStoreAvailability: () => null }));
vi.mock("../../hooks/useOrderCutoff", () => ({ useMinutesToCutoff: () => null, cutoffParts: vi.fn() }));
vi.mock("../../utils/productPrice", () => ({ canBuyNow: () => true, hasProductPrice: () => true }));
vi.mock("../MarkdownPrice", () => ({ DisplayPriceText: () => <span data-testid="price" /> }));
vi.mock("../PdpScentFamily", () => ({ PdpScentFamily: () => null }));
vi.mock("./PdpBuyBar", () => ({ PdpBuyBar: () => <div data-testid="buy" /> }));
vi.mock("./PdpInstalments", () => ({ PdpInstalments: () => <div data-testid="instalments" /> }));
vi.mock("./PdpOtherBottles", () => ({ PdpOtherBottles: () => null }));

import type { CatalogProduct } from "../../constants/catalogProducts";
import { PdpBuyBox } from "./PdpBuyBox";

/** "Add to bag" shows when the page opens: only the slim pay-later lines sit above the buy row. */
describe("PdpBuyBox order", () => {
  it("shows price, pay-later lines and the buy row, then delivery lines and offers", () => {
    render(
      <PdpBuyBox
        product={{ id: "p1", sku: "S1", title: "Scent" } as unknown as CatalogProduct}
        formatLabel="EDP"
        description={null}
        reviewSummary={null}
        showReviewRating={false}
        metafields={null}
        daysLine="days"
        thresholdLine="free delivery"
        returnLine="returns"
        zoneCode="URD1"
        cartLine={undefined}
        familyCode={null}
      />,
    );
    const order = [
      screen.getByTestId("price"),
      screen.getByTestId("instalments"),
      screen.getByTestId("buy"),
      screen.getByText("days"),
      screen.getByText("returns"),
      screen.getByTestId("offers"),
    ];
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("draws no empty line under the name when the product has no bottle type or size", () => {
    render(
      <PdpBuyBox
        product={{ id: "p1", sku: "S1", title: "Scent" } as unknown as CatalogProduct}
        formatLabel=" "
        description={null}
        reviewSummary={null}
        showReviewRating={false}
        metafields={null}
        daysLine={null}
        thresholdLine={null}
        zoneCode="URD1"
        cartLine={undefined}
        familyCode={null}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 }).parentElement?.nextElementSibling).not.toBeEmptyDOMElement();
  });
});
