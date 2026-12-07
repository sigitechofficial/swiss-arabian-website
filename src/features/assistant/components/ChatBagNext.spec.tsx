import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatBagNext } from "./ChatBagNext";

vi.mock("@/features/promotions/hooks/useApplicablePromotions", () => ({
  useApplicablePromotions: () => ({ data: { progress: {} } }),
}));
vi.mock("@/features/promotions/utils/progressView", () => ({
  compactProgressView: () => ({ kind: "rail", headline: "Add 1 more to get 20% off", note: null, meter: 50 }),
}));

describe("ChatBagNext (UAE-G358)", () => {
  it("fills the meter with the brand accent class and sets only its width inline", () => {
    render(<ChatBagNext accent="bg-brand-accent" />);
    const bar = screen.getByRole("progressbar");
    const fill = bar.firstElementChild as HTMLElement;
    expect(fill).toHaveClass("bg-brand-accent");
    expect(fill.style.width).toBe("50%");
    expect(fill.style.background).toBe("");
  });
});
