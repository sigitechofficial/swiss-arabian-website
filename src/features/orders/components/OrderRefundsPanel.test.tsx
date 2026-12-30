import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarketTimeZoneProvider } from "@/lib/storefront/MarketTimeZoneProvider";
import { readCustomerRefunds } from "../utils/orderRefunds";
import { OrderRefundsPanel } from "./OrderRefundsPanel";

const show = (raw: unknown) =>
  render(
    <MarketTimeZoneProvider timeZone="Asia/Dubai">
      <OrderRefundsPanel refunds={readCustomerRefunds(raw)} currency="AED" />
    </MarketTimeZoneProvider>,
  );

describe("OrderRefundsPanel", () => {
  it("names the items, the amount and where it goes, without payment details", () => {
    show([
      {
        refundId: "r-1",
        refundNumber: "RFND-1",
        state: "completed",
        requestedAmount: "99.00",
        refundedAmount: "99.00",
        currency: "AED",
        completedAt: "2026-12-28T09:00:00Z",
        parts: [{ type: "card", amount: "99.00", currency: "AED", state: "done" }],
        items: [{ orderLineId: "l-1", name: "OUD PERFUME", quantity: 2 }],
      },
    ]);
    const panel = screen.getByRole("heading", { name: "Refunds" }).closest("section")!;
    expect(panel.textContent).toMatch(/99\.00/);
    expect(panel.textContent).toContain("2 ×");
    expect(panel.textContent).toContain("Oud Perfume");
    expect(panel.textContent).not.toContain("ending");
  });

  it("shows nothing without refunds, also when an older backend sends none", () => {
    expect(show(undefined).container.textContent).toBe("");
  });
});
