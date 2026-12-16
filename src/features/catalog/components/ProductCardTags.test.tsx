import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductCardTags } from "./ProductCardTags";

/** "New" and "Best seller" share the design's one sand label; the backend decides who carries one. */
describe("ProductCardTags", () => {
  it("shows both labels in the same look, and nothing without a badge", () => {
    const { container, rerender } = render(<ProductCardTags badge="new" />);
    const look = screen.getByText("New").parentElement!.className;
    expect(look).toContain("--beige");
    rerender(<ProductCardTags badge="bestSeller" />);
    expect(screen.getByText("Best Seller").parentElement!.className).toBe(look);
    rerender(<ProductCardTags badge={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
