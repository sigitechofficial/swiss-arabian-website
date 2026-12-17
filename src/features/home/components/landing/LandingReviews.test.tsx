import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingReviews } from "./LandingReviews";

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

describe("the reviews row", () => {
  it("keeps every review in one scrolling row", () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, body: `Review ${i}`, reviewerName: "Sara" }));
    render(<LandingReviews items={items} />);
    const list = screen.getByRole("list");
    expect(list.children).toHaveLength(6);
    expect(list.className).toContain("overflow-x-auto");
  });
});
