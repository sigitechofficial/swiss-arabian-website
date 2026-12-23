import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// An order line shows what the bag showed with the product (owner, 2026-12-14): the bag's own
// bundle pill, offer tags and offer price, read from the order's frozen offers keyed by order line.
vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key} ${JSON.stringify(values)}` : key,
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

import { HistoricalGiftNote } from "./HistoricalGiftNote";
import { OrderGiftPrice, OrderLineOffers, OrderLinePrice, orderLinePrices } from "./OrderLineOffers";

const promotions = {
  v: 1,
  applied: [
    {
      kind: "AUTOMATIC",
      code: "SET3",
      label: "Any 3 Zeyn",
      metadata: {
        setBundle: { lines: [{ ref: "ol-1", sku: "Z1", labelFact: { kind: "BUNDLE_PART", percentOff: "15" } }] },
      },
    },
    { kind: "AUTOMATIC", code: "SPEND400", label: "10% off · spend 400+" },
  ],
  lineAllocations: [
    {
      ref: "ol-1",
      sku: "Z1",
      amount: "25.00",
      parts: [
        { code: "SET3", label: "Any 3 Zeyn", amount: "15.00" },
        { code: "SPEND400", label: "10% off · spend 400+", amount: "10.00" },
      ],
    },
  ],
} as never;

const line = { orderLineId: "ol-1", sku: "Z1", unitPrice: "50.00", quantity: "2", currencyCode: "AED" };

describe("an order line's offers", () => {
  afterEach(cleanup);

  it("shows the bundle pill and the other offers' tags, as the bag does", () => {
    render(<OrderLineOffers promotions={promotions} line={line} currency="AED" locale="en" />);
    expect(screen.getByText(/bundle\.pill\.part/)).toBeTruthy();
    expect(screen.getByText("10% off · spend 400+")).toBeTruthy();
    // The bundle offer is named by its pill only (QA-132).
    expect(screen.queryByText("Any 3 Zeyn")).toBeNull();
  });

  it("shows the price before offers struck through above the price paid", () => {
    expect(orderLinePrices(promotions, line, "AED")).toEqual({ list: 100, sale: 75 });
    const { container } = render(
      <OrderLinePrice promotions={promotions} line={line} currency="AED" className="price" />,
    );
    expect(container.querySelector(".line-through")?.textContent).toMatch(/100/);
    expect(container.textContent).toMatch(/75/);
  });

  it("adds nothing to a line the order gave no offer", () => {
    const plain = { ...line, orderLineId: "ol-9", sku: "X1" };
    const { container } = render(<OrderLineOffers promotions={promotions} line={plain} currency="AED" locale="en" />);
    expect(container.textContent).toBe("");
    expect(orderLinePrices(promotions, plain, "AED")).toEqual({ list: 100, sale: null });
  });

  it("names the offer a free gift came from", () => {
    render(
      <OrderLineOffers
        promotions={promotions}
        line={{ ...line, isGift: true, giftOfferLabel: "Free mist over 300" }}
        currency="AED"
        locale="en"
      />,
    );
    expect(screen.getByText("Free mist over 300")).toBeTruthy();
  });

  it("shows nothing extra for an order from an older server without promotions", () => {
    const { container } = render(<OrderLineOffers promotions={undefined} line={line} currency="AED" locale="en" />);
    expect(container.textContent).toBe("");
  });
});

describe("a free gift's worth", () => {
  afterEach(cleanup);
  const gift = { orderLineId: "g-1", sku: "G1", unitPrice: "390.00", quantity: "1", currencyCode: "AED", isGift: true };

  it("strikes the gift's normal price through above Free", () => {
    const { container } = render(<OrderGiftPrice line={gift} currency="AED" className="price" />);
    expect(container.querySelector("s")?.textContent).toMatch(/390/);
    expect(container.textContent).toMatch(/orders\.free$/);
  });

  it("says only Free when the price is unknown", () => {
    const { container } = render(<OrderGiftPrice line={{ ...gift, unitPrice: "0" }} currency="AED" className="price" />);
    expect(container.querySelector("s")).toBeNull();
  });

  it("counts only the gifts still on the order in the summary", () => {
    const { container } = render(
      <HistoricalGiftNote snapshot={null} lines={[gift, { ...gift, cancelled: true }, line]} currency="AED" className="note" />,
    );
    expect(container.textContent).toMatch(/freeGiftIncludedWorth.*390/);
  });
});
