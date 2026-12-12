import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCartStore } from "@/stores/useCartStore";
import { MarketSwitchConfirm } from "./MarketSwitchConfirm";

/** Owner 2026-12-12: the market switch says what happens in numbers, and "Stay" is the safe, strong answer. */
describe("MarketSwitchConfirm", () => {
  beforeEach(() => {
    useCartStore.setState({
      lines: [
        { variantId: "a", slug: "a", title: "A", unitPrice: 500, currency: "AED", quantity: 2 },
        { variantId: "b", slug: "b", title: "B", unitPrice: 0, currency: "AED", quantity: 1 },
      ],
      totals: {
        subtotal: 991.95,
        total: 991.95,
        discount: 0,
        shipping: 0,
        tax: 0,
        amountPayable: 991.95,
        currency: "AED",
        itemCount: 2,
        totalQty: 3,
      },
    });
  });

  it("says what happens to this bag and the other market's currency; Stay is the main button", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <MarketSwitchConfirm
        current={{ name: "UAE", countryCode: "AE", currency: "AED" }}
        target={{ name: "Kuwait", countryCode: "KW", currency: "KWD" }}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("Change to Kuwait?");
    // The amount sits in its own left-to-right run inside the sentence.
    expect(screen.getByRole("dialog").textContent).toMatch(/Your UAE bag \(3 items, .*991\.95.*\) is kept/);
    expect(screen.getByText(/prices are in KWD/)).toBeInTheDocument();
    // Focus starts on the title: no answer is given by a stray Enter.
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }));
    fireEvent.click(screen.getByRole("button", { name: "Stay in UAE" }));
    expect(onCancel).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Change to Kuwait" }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it("asks nothing without a market to switch to", () => {
    const { container } = render(
      <MarketSwitchConfirm current={{ name: "UAE" }} target={null} onConfirm={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
