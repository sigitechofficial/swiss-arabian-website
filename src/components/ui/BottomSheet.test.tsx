import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
    // A 30px disc with 7px more to tap on every side.
    const close = screen.getByRole("button", { name: "Close" }).className;
    expect(close).toContain("size-[30px]");
    expect(close).toContain("before:-inset-[7px]");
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

  it("bare: the close sits in its own row above the content, never floated over its heading", () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="Message" bare>
        <h2>WELCOME! HERE IS YOUR</h2>
      </BottomSheet>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    const row = close.parentElement as HTMLElement;
    expect(row.hasAttribute("data-sheet-close-row")).toBe(true);
    expect(close.className).not.toContain("absolute");
    expect(row.contains(screen.getByRole("heading"))).toBe(false);
    // A light ×, not a bordered disc.
    expect(close.className).toContain("border-0");
  });

  it("bare: no grab handle beside the close button; the titled sheet keeps it", () => {
    const { container, unmount } = render(
      <BottomSheet open onClose={vi.fn()} title="Message" bare>
        <p>Offer</p>
      </BottomSheet>,
    );
    expect(container.ownerDocument.querySelector("span.rounded-full")).toBeNull();
    unmount();
    render(
      <BottomSheet open onClose={vi.fn()} title="Ship to">
        <p>United Arab Emirates</p>
      </BottomSheet>,
    );
    expect(document.querySelector("span.rounded-full")).not.toBeNull();
  });

  it("bare: opening moves focus to the sheet, not the close button; Tab reaches Close first", async () => {
    const user = userEvent.setup();
    render(
      <BottomSheet open onClose={vi.fn()} title="Message" bare>
        <input aria-label="Email" />
      </BottomSheet>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).not.toHaveFocus();
    expect(document.activeElement?.contains(close)).toBe(true);
    await user.tab();
    expect(close).toHaveFocus();
  });

  it("bare: a downward swipe on the close row closes the sheet", () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="Message" bare>
        <p>Offer</p>
      </BottomSheet>,
    );
    const row = screen.getByRole("button", { name: "Close" }).parentElement as HTMLElement;
    fireEvent.touchStart(row, { touches: [{ clientY: 100 }] });
    fireEvent.touchEnd(row, { changedTouches: [{ clientY: 160 }] });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
