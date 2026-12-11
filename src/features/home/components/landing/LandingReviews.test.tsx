import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingReviews, reviewColumns } from "./LandingReviews";

describe("LandingReviews (UAE-G363)", () => {
  it("shows no stars for a review without a rating, and no fixed five-star summary", () => {
    const { container } = render(
      <LandingReviews
        summaryLabel="Loved by our customers"
        items={[{ id: "r1", body: "Lovely oud.", reviewerName: "Sara" }]}
      />,
    );
    expect(screen.getByText("Loved by our customers")).toBeInTheDocument();
    expect(container.textContent).not.toContain("★");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the review's own rating", () => {
    render(<LandingReviews items={[{ id: "r1", body: "Good.", reviewerName: "Ali", rating: 4 }]} />);
    expect(screen.getByRole("img").textContent).toBe("★★★★");
  });
});

// Azure dev (2026-12-11): 4 reviews in 3 fixed columns left one card alone on the last row.
describe("review columns", () => {
  it("never leaves a single card on the last row", () => {
    for (let count = 1; count <= 12; count += 1) {
      const cols = reviewColumns(count);
      const last = count % cols;
      expect(last === 1 && count > 1).toBe(false);
    }
    expect(reviewColumns(4)).toBe(4);
    expect(reviewColumns(3)).toBe(3);
    expect(reviewColumns(7)).toBe(4);
  });
});
