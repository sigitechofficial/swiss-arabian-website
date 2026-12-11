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

  it("has a 44px close button", () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="Ship to">
        <p>United Arab Emirates</p>
      </BottomSheet>,
    );
    expect(screen.getByRole("button", { name: "Close" }).className).toContain("size-11");
  });

  it("bare: no title row for content with its own heading, the title only names the sheet (QA-88)", () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="Message" bare>
        <h2>Welcome to the family</h2>
      </BottomSheet>,
    );
    expect(screen.queryByText("Message")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Message" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" }).className).toContain("size-11");
  });
});
