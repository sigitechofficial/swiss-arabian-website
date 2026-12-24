import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OrderChangedModal } from "./OrderChangedModal";
import type { OrderChanges } from "../utils/orderChanges";

const priceUp: OrderChanges = {
  removed: [],
  repriced: [{ sku: "SKU-1", name: "Oud", from: 100, to: 150 }],
  added: [],
  quantityChanged: [],
  delivery: null,
  offersEnded: [],
  offersAdded: [],
  giftCardsRemoved: [],
  storeCredit: null,
  total: { from: 100, to: 150 },
  amountPayable: null,
  currency: "AED",
  nothingOrderable: false,
};

describe("OrderChangedModal focus (UAE-G378)", () => {
  it("opens with focus on the title, not on the button that places the higher order", () => {
    const onConfirm = vi.fn();
    render(<OrderChangedModal changes={priceUp} onConfirm={onConfirm} onReview={vi.fn()} onBackToBag={vi.fn()} />);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }));
    fireEvent.keyDown(document.activeElement as Element, { key: "Enter" });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("is a modal <dialog> (page behind inert, Tab kept inside) and Escape means Review (UAE-G373)", () => {
    const onReview = vi.fn();
    render(<OrderChangedModal changes={priceUp} onConfirm={vi.fn()} onReview={onReview} onBackToBag={vi.fn()} />);
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.open).toBe(true);
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect(onReview).toHaveBeenCalledTimes(1);
  });
});

describe("OrderChangedModal says exactly what changed (owner 2026-12-12)", () => {
  it("names an added item, a quantity change and the delivery fee, then the old and new totals", () => {
    const changes: OrderChanges = {
      ...priceUp,
      repriced: [],
      added: [{ sku: "MM", name: "Mandarin & Musk", amount: 41.65 }],
      quantityChanged: [{ sku: "CB", name: "Casablanca", from: 2, to: 3 }],
      delivery: { from: 15, to: 0 },
      total: { from: 950.3, to: 991.95 },
    };
    render(<OrderChangedModal changes={changes} onConfirm={vi.fn()} onReview={vi.fn()} onBackToBag={vi.fn()} />);
    expect(screen.getByText("Mandarin & Musk was added to your order.")).toBeInTheDocument();
    expect(screen.getByText("Casablanca: quantity changed")).toBeInTheDocument();
    expect(screen.getByText("Delivery")).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    // The primary button pays the new total, named.
    expect(screen.getByRole("button", { name: /^Pay .*991\.95/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review my order" })).toBeInTheDocument();
  });

  it("names the gift card that can no longer be used (BUG-019)", () => {
    render(
      <OrderChangedModal
        changes={{ ...priceUp, repriced: [], total: { from: 126, to: 126 }, giftCardsRemoved: ["••••1234"] }}
        onConfirm={vi.fn()}
        onReview={vi.fn()}
        onBackToBag={vi.fn()}
      />,
    );
    // Without the marks that keep the code left to right in an Arabic sentence.
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent?.replace(/[\u2066-\u2069]/g, ""));
    expect(rows).toEqual(["Gift card ••••1234 can no longer be used and was removed from your order."]);
    expect(screen.getByRole("button", { name: /^Pay .*126/ })).toBeInTheDocument();
  });

  it("offers only Back to bag when nothing can be ordered", () => {
    const onBackToBag = vi.fn();
    render(
      <OrderChangedModal
        changes={{ ...priceUp, nothingOrderable: true }}
        onConfirm={vi.fn()}
        onReview={vi.fn()}
        onBackToBag={onBackToBag}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Back to bag" }));
    expect(onBackToBag).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /^Pay / })).toBeNull();
  });
});
