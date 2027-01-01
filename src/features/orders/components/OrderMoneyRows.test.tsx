import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderMoneyRows } from "./OrderMoneyRows";

/** The audit's order URD1-MXM6E7IK-C3DB93 (AUD-05 / D82): ⃃340, offer −⃃34, gift card ⃃50, charged ⃃256. */
const totals = {
  subtotal: "340.00",
  discount: "34.00",
  shipping: "0.00",
  tax: "14.57",
  total: "306.00",
  giftCardApplied: "50.00",
  loyaltyApplied: "0.00",
  amountPayable: "256.00",
  payableRounding: "0.00",
  exchangeCreditApplied: "0.00",
};
const offers = [{ campaignCode: "QA10", title: "QA TEST 10% off gift sets", amount: "34.00", level: "ORDER" }] as never;

function rows(listedOffers: unknown = offers, money: typeof totals = totals, hasCancelledItems = false) {
  render(
    <dl>
      <OrderMoneyRows
        totals={money}
        taxDisplay={{ pricesIncludeTax: true, taxLabel: "VAT" }}
        currency="AED"
        paymentLabel="Test Payment"
        listedOffers={listedOffers as never}
        hasCancelledItems={hasCancelledItems}
        beforeTotal={<div data-testid="offers-slot" />}
      />
    </dl>,
  );
  return [...document.querySelectorAll("dl > div")].map((row) => row.textContent?.replace(/\s+/g, " ").trim());
}

describe("Swiss Arabian order money rows (UAE-G1079)", () => {
  it("shows the gift card and what the payment method collected after the total (D82)", () => {
    const text = rows();
    const total = text.findIndex((row) => row?.startsWith("Total"));
    expect(total).toBeGreaterThan(-1);
    expect(text.slice(total + 1).join(" | ")).toMatch(/gift card.*50\.00.*\|.*Test Payment.*256\.00/i);
  });

  it("does not list the offers' saving twice when they are listed one by one (AUD-05)", () => {
    expect(rows().some((row) => row?.startsWith("Discount"))).toBe(false);
  });

  it("keeps the Discount row when no offers are listed (e.g. a code)", () => {
    expect(rows([]).some((row) => row?.startsWith("Discount"))).toBe(true);
  });

  it("puts the order's own offers right above the total", () => {
    rows();
    expect(screen.getByTestId("offers-slot")).toBeInTheDocument();
  });

  // TSAUAE725714: AED 230 paid by gift card, an item of 80 cancelled: "Total 150, Paid by gift card -230".
  it("says what goes back for a cancelled item, so the rows add up", () => {
    const money = { ...totals, total: "150.00", giftCardApplied: "230.00", amountPayable: "0.00" };
    const text = rows([], money, true);
    const total = text.findIndex((row) => row?.startsWith("Total"));
    expect(text.slice(total + 1).join(" | ")).toMatch(/gift card.*230\.00.*\|.*Refund for cancelled items.*80\.00/i);
  });

  it("adds no such row when the gift card covers only what is left", () => {
    const money = { ...totals, total: "226.00", giftCardApplied: "50.00", amountPayable: "176.00" };
    expect(rows([], money, true).some((row) => row?.startsWith("Refund for cancelled"))).toBe(false);
  });

  // A replacement order: AED 110, the item sent back covered 70, the courier collects 40.
  it("shows the exchange credit, so the total and what is collected add up", () => {
    const text = rows([], { ...totals, total: "110.00", giftCardApplied: "0.00", exchangeCreditApplied: "70.00", amountPayable: "40.00" });
    const total = text.findIndex((row) => row?.startsWith("Total"));
    expect(text.slice(total + 1).join(" | ")).toMatch(/Exchange credit.*70\.00.*\|.*Test Payment.*40\.00/);
  });

  // QA 18 Dec (URD1-MXSV5TXR-65B123): a gift card paid everything, yet "Credit / Debit Card AED 0.00" was listed.
  it("leaves out the payment method when gift cards and points paid everything", () => {
    const text = rows(offers, { ...totals, giftCardApplied: "306.00", amountPayable: "0.00" });
    const total = text.findIndex((row) => row?.startsWith("Total"));
    expect(text.slice(total + 1).join(" | ")).toMatch(/gift card.*306\.00/i);
    expect(text.join(" | ")).not.toContain("Test Payment");
  });
});
