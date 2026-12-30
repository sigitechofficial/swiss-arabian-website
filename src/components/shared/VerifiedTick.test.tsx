import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rvVerifiedTipOpen } from "@/styles/pdpReviewsChrome";
import { VerifiedTick } from "./VerifiedTick";

describe("the verified buyer's tick (owner, 2026-12-28)", () => {
  it("says what it means to a screen reader, and shows the words on a press until a press elsewhere", () => {
    render(<VerifiedTick label="Verified buyer" />);
    const tick = screen.getByRole("button", { name: "Verified buyer" });
    const words = screen.getByText("Verified buyer");
    expect(words).not.toHaveClass(...rvVerifiedTipOpen.split(" "));
    fireEvent.click(tick);
    expect(words).toHaveClass(...rvVerifiedTipOpen.split(" "));
    fireEvent.pointerDown(document.body);
    expect(words).not.toHaveClass(...rvVerifiedTipOpen.split(" "));
  });
});
