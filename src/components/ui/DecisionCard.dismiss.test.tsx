import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DecisionCard } from "./DecisionDialog";

describe("DecisionCard: × and Escape give the safe answer (tester 2026-12-13)", () => {
  it("closes with its × and with Escape while focus is inside", () => {
    const onDismiss = vi.fn();
    render(
      <DecisionCard
        cardKey="test-card"
        title="Shopping from Saudi Arabia?"
        primary={{ label: "Shop in Saudi Arabia", onClick: vi.fn() }}
        secondary={{ label: "Stay", onClick: vi.fn() }}
        onDismiss={onDismiss}
        dismissLabel="Close"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    const stay = screen.getByRole("button", { name: "Stay" });
    stay.focus();
    fireEvent.keyDown(stay, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it("has no × when there is no safe answer", () => {
    render(<DecisionCard cardKey="test-card-2" title="Question" primary={{ label: "Yes", onClick: vi.fn() }} />);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });
});
