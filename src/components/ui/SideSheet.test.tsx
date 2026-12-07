import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SideSheet } from "./SideSheet";
import { BottomSheet } from "./BottomSheet";

describe("sheets are modal dialogs (UAE-G373)", () => {
  it("SideSheet opens a modal <dialog> named by its label with focus inside", () => {
    render(
      <SideSheet open onClose={vi.fn()} label="Filters">
        <button type="button">Apply</button>
      </SideSheet>,
    );
    const dialog = screen.getByRole("dialog", { name: "Filters" }) as HTMLDialogElement;
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.open).toBe(true);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("BottomSheet opens a modal <dialog> named by its title with focus inside", () => {
    render(
      <BottomSheet open onClose={vi.fn()} title="Sort">
        <button type="button">Newest</button>
      </BottomSheet>,
    );
    const dialog = screen.getByRole("dialog", { name: "Sort" }) as HTMLDialogElement;
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});
