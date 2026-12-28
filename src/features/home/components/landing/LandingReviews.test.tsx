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

describe("products and the page of all reviews", () => {
  const review = { id: "r1", body: "Good.", reviewerName: "Ali", productLabel: "SHAGHAF OUD" };

  it("links a review to its product, and names one with no page here without a link", () => {
    render(<LandingReviews items={[{ ...review, productSlug: "shaghaf-oud" }, { ...review, id: "r2" }]} />);
    const names = screen.getAllByText("Shaghaf Oud");
    expect(names).toHaveLength(2);
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      expect.stringContaining("/products/shaghaf-oud"),
    ]);
  });

  it("shows View all only when the page is given", () => {
    const { rerender } = render(<LandingReviews items={[review]} />);
    expect(screen.queryByRole("link")).toBeNull();
    rerender(<LandingReviews items={[review]} allReviewsHref="/reviews" />);
    expect(screen.getByRole("link").getAttribute("href")).toContain("/reviews");
    expect(screen.getByRole("link").textContent).toBe("View all");
  });
});

describe("two rows (Admin: Rows on laptops)", () => {
  const some = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: String(i), body: `Words ${i}`, reviewerName: "Ali" }));

  it("shows the button to every review under the cards, instead of the link beside the heading", () => {
    render(<LandingReviews items={some(8)} displayLimit={8} rows={2} allReviewsHref="/reviews" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["View more reviews"]);
  });

  it("keeps one row while the reviews fit in it", () => {
    render(<LandingReviews items={some(4)} rows={2} allReviewsHref="/reviews" />);
    expect(screen.getByRole("link").textContent).toBe("View all");
  });
});

describe("a verified buyer (owner, 2026-12-28)", () => {
  it("has the green tick after the name, and nobody else has it", () => {
    render(
      <LandingReviews
        items={[
          { id: "r1", body: "Good.", reviewerName: "Ali", verifiedBuyer: true },
          { id: "r2", body: "Lovely.", reviewerName: "Sara", verifiedBuyer: false },
        ]}
      />,
    );
    const tick = screen.getByRole("button", { name: "Verified buyer" });
    expect(tick.parentElement).toHaveTextContent("Ali");
  });
});
