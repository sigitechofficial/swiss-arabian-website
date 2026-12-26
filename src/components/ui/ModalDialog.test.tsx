import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ModalDialog } from "./ModalDialog";

function Harness({ dismissible = true, onClose = vi.fn() }: { dismissible?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <ModalDialog
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        label="Gift"
        dismissible={dismissible}
        initialFocus={field}
      >
        <button type="button">First</button>
        <input ref={field} aria-label="Name" />
      </ModalDialog>
    </>
  );
}

describe("ModalDialog (UAE-G373)", () => {
  it("takes clicks even when opened inside an area that ignores them (a product card's button slot)", () => {
    render(
      <div className="pointer-events-none">
        <Harness />
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = screen.getByRole("dialog", { name: "Gift" });
    // pointer-events is inherited, also into the top layer: the dialog must set it back itself.
    expect(dialog).toHaveClass("pointer-events-auto");
  });

  it("opens as a modal <dialog>, focuses the chosen control and locks page scroll", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = screen.getByRole("dialog", { name: "Gift" }) as HTMLDialogElement;
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.open).toBe(true);
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.documentElement).toHaveAttribute("data-overlay-open");
  });

  it("closes on Escape and gives focus back to the opener", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.documentElement).not.toHaveAttribute("data-overlay-open");
  });

  it("stays open on Escape when it may not be dismissed", () => {
    const onClose = vi.fn();
    render(<Harness dismissible={false} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
  });
});
