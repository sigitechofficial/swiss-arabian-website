import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { OrderResponse } from "../types/checkout";
import { OrderSummary } from "./StripePaymentFormView";

function order(totals: Record<string, string | null>) {
  return {
    orderNumber: "SA-1",
    currency: "AED",
    lines: [],
    taxDisplay: null,
    totals: { subtotal: "300.00", discount: "0", shipping: "0", tax: "0", total: "300.00", ...totals },
  } as unknown as OrderResponse;
}

const rows = () => screen.getAllByRole("term").map((term) => `${term.textContent}: ${term.nextElementSibling?.textContent?.replace(/[^\d.−-]/g, "")}`);

describe("the card payment page's order summary", () => {
  // It showed "Total 180" under a 300 subtotal, with nothing said about the gift card.
  it("names the gift card, points and store credit, and what is left to pay", () => {
    render(
      <OrderSummary
        order={order({ giftCardApplied: "100.00", loyaltyApplied: "15.00", storeCreditApplied: "5.00", amountPayable: "180.00" })}
        loading={false}
        payable={{ amount: 180, currency: "AED" }}
      />,
    );
    const text = rows().join("\n");
    expect(text).toMatch(/Total: 300\.00/);
    for (const amount of ["−100.00", "−15.00", "−5.00"]) expect(text).toContain(amount);
    expect(text).toMatch(/To pay now: 180\.00$/);
  });

  it("shows the provider's own amount as what is paid", () => {
    render(<OrderSummary order={order({ giftCardApplied: "100.00", amountPayable: "200.00" })} loading={false} payable={{ amount: 199.5, currency: "AED" }} />);
    expect(rows().at(-1)).toBe("To pay now: 199.50");
  });

  it("ends with the total when a card pays everything", () => {
    render(<OrderSummary order={order({ amountPayable: "300.00" })} loading={false} payable={{ amount: 300, currency: "AED" }} />);
    expect(rows().at(-1)).toBe("Total: 300.00");
  });

  it("keeps an amount in another currency apart from the order's total", () => {
    render(<OrderSummary order={order({})} loading={false} payable={{ amount: 81.7, currency: "USD" }} />);
    expect(rows().slice(-2)).toEqual(["Total: 300.00", "To pay now: 81.70"]);
  });
});
