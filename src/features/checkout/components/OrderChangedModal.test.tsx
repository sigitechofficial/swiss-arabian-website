import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OrderChangedModal } from "./OrderChangedModal";
import type { OrderChanges } from "../utils/orderChanges";

const priceUp: OrderChanges = {
  removed: [],
  repriced: [{ sku: "SKU-1", name: "Oud", from: 100, to: 150 }],
  offersEnded: [],
  offersAdded: [],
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
