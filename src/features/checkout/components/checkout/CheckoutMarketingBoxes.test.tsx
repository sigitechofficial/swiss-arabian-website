import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutMarketingBoxes } from "./CheckoutMarketingBoxes";

describe("marketing boxes (ST-07)", () => {
  it("shows the backend's words, unticked, and reports the shopper's tick by channel", () => {
    const onChange = vi.fn();
    render(<CheckoutMarketingBoxes boxes={[{ channel: "EMAIL", text: "Email me news" }]} ticked={[]} onChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Email me news" });
    expect(box).not.toBeChecked();
    // Agreeing is the shopper's choice: never needed to order.
    expect(box).not.toBeRequired();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith("EMAIL", true);
  });

  it("shows nothing when the market has no box", () => {
    const { container } = render(<CheckoutMarketingBoxes boxes={[]} ticked={[]} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
