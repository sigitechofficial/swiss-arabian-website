import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { shortCount } from "../utils/shortCount";
import { CardRating } from "./CardRating";

describe("CardRating", () => {
  it("shows the average and the number of reviews, and says both in words", () => {
    const { container } = render(<CardRating rating={{ average: 5, count: 12 }} />);
    expect(container.querySelector("[data-card-rating] bdi")!.textContent).toBe("5.0 (12)");
    expect(screen.getByText(/5\.0 out of 5 stars, 12 reviews/)).toBeTruthy();
  });

  it("shortens thousands on the card and keeps the exact number in words", () => {
    const { container } = render(<CardRating rating={{ average: 4.9, count: 1999 }} />);
    expect(container.querySelector("[data-card-rating] bdi")!.textContent).toBe(`4.9 (${shortCount(1999, "en")})`);
    expect(container.textContent).not.toContain("(1999)");
    expect(screen.getByText(/1,?999 reviews/)).toBeTruthy();
  });

  it("shows nothing without reviews", () => {
    const { container } = render(<CardRating rating={null} />);
    expect(container.innerHTML).toBe("");
  });
});
