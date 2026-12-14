import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BagLine } from "./BagLine";

// Owner 2026-12-14: a bin instead of the word "Remove", still named for screen readers.
describe("Sapil bag line remove bin", () => {
  it("is an icon button named for the product, with a tooltip, that removes the line", () => {
    const onRemove = vi.fn();
    render(
      <BagLine
        name="Mystic Elixir"
        href="/products/mystic-elixir"
        detail="100ml"
        quantity={2}
        onQuantityChange={vi.fn()}
        total="AED 168"
        onRemove={onRemove}
        labels={{
          remove: "Remove",
          removeItem: "Remove Mystic Elixir",
          was: "was",
          stepper: { group: "Quantity, Mystic Elixir", decrease: "Decrease Mystic Elixir", increase: "Increase Mystic Elixir" },
        }}
      />,
    );
    const bin = screen.getByTitle("Remove");
    expect(bin).toHaveAccessibleName("Remove Mystic Elixir");
    expect(bin.textContent).toBe("");
    expect(bin.querySelector("svg")).not.toBeNull();
    fireEvent.click(bin);
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
