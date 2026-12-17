import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardScent, scentLabels } from "./CardScent";

describe("CardScent: the scent's two main notes on a homepage card", () => {
  it("shows the first two, in the product's order", () => {
    const { container } = render(<CardScent codes={["fruity", "floral", "amber"]} />);
    expect(container).toHaveTextContent(/^Fruity · Floral$/);
  });

  it("shows one when the product has one, with its words apart", () => {
    expect(scentLabels(["white-floral"])).toEqual(["White Floral"]);
  });

  it("shows nothing without notes, or an empty line when its row has them", () => {
    const { container, rerender } = render(<CardScent codes={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CardScent codes={null} reserve />);
    expect(container.querySelector("p")).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent(/^$/);
  });
});
