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

  it("WhatsApp has its own box, unticked, with the backend's sentence as it came (ST-53)", () => {
    const onChange = vi.fn();
    const text = "News on WhatsApp, to \u2066+971500000001\u2069.";
    render(
      <CheckoutMarketingBoxes
        boxes={[
          { channel: "EMAIL", text: "Email me news" },
          { channel: "WHATSAPP", text },
        ]}
        ticked={["EMAIL"]}
        onChange={onChange}
      />,
    );
    const box = screen.getByRole("checkbox", { name: text });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith("WHATSAPP", true);
  });

  it("shows nothing when the market has no box", () => {
    const { container } = render(<CheckoutMarketingBoxes boxes={[]} ticked={[]} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
