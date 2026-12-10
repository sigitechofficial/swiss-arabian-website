import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BottomSheet } from "./BottomSheet";

describe("BottomSheet", () => {
  it("draws its own ink, not the colour of the control that opened it (top bar 'Ship to' sheet)", () => {
    render(
      <div className="text-white/80">
        <BottomSheet open onClose={vi.fn()} title="Ship to">
          <p>United Arab Emirates</p>
        </BottomSheet>
      </div>,
    );
    const title = screen.getByText("Ship to");
    expect(title.closest(".text-brand-ink")).not.toBeNull();
  });
});
