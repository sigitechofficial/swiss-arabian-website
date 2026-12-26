import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardScent, scentLabels } from "./CardScent";

describe("CardScent: the scent's main families above a card's name", () => {
  it("shows the first two, in the product's order", () => {
    const { container } = render(<CardScent codes={["fruity", "floral", "amber"]} />);
    expect(container).toHaveTextContent(/^Fruity · Floral$/);
  });

  it("leaves the second family out on phones, with its dot, so the line stays single", () => {
    render(<CardScent codes={["fruity", "floral"]} />);
    expect(screen.getByText("· Floral")).toHaveClass("max-[767px]:hidden");
    expect(screen.getByText("Fruity")).not.toHaveClass("max-[767px]:hidden");
  });

  it("shows one when the product has one, with its words apart", () => {
    expect(scentLabels(["white-floral"])).toEqual(["White Floral"]);
  });

  it("draws no empty line without families", () => {
    const { container, rerender } = render(<CardScent codes={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CardScent codes={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the line empty, and silent, beside cards that name a scent (owner, 2026-12-26)", () => {
    const { container } = render(<CardScent codes={null} keepLine />);
    expect(container.querySelector("p")).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent?.trim()).toBe("");
  });
});
