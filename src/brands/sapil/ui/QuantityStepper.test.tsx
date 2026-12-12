import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuantityStepper } from "./QuantityStepper";

describe("Sapil QuantityStepper limit (UAE-G461)", () => {
  it("has no cap of its own when the server sends no limit", () => {
    const onChange = vi.fn();
    render(<QuantityStepper labels={{ group: "Quantity, Berry Crush", decrease: "Decrease Berry Crush", increase: "Increase Berry Crush", remove: "Remove Berry Crush" }} value={99} onChange={onChange} />);
    const increase = screen.getByRole("button", { name: "Increase Berry Crush" });
    expect(increase).toBeEnabled();
    fireEvent.click(increase);
    expect(onChange).toHaveBeenCalledWith(100);
  });

  it("stops at the limit it is given", () => {
    render(<QuantityStepper labels={{ group: "Quantity, Berry Crush", decrease: "Decrease Berry Crush", increase: "Increase Berry Crush", remove: "Remove Berry Crush" }} value={9} max={9} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Increase Berry Crush" })).toBeDisabled();
  });
});
