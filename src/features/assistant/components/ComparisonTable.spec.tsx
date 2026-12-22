import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ComparisonTable } from "./ComparisonTable";
import type { AssistantComparedProduct, AssistantComparison } from "../types";

const product = (
  over: Partial<AssistantComparedProduct>,
): AssistantComparedProduct => ({
  productId: "p",
  name: "P",
  price: 80,
  currency: "AED",
  size: "EDP - 75ML",
  inStock: true,
  topNotes: null,
  heartNotes: null,
  baseNotes: null,
  family: null,
  ...over,
});

const comparison: AssistantComparison = {
  products: [
    product({
      productId: "a",
      name: "SHAGHAF (M)",
      topNotes: "Lemon, Lavender",
      heartNotes: "Nutgrass, Sea Notes",
      baseNotes: "Patchouli, Amber",
      family: "Oriental, Woody",
    }),
    product({
      productId: "b",
      name: "SHAGHAF OUD",
      topNotes: "Saffron, Oud",
      baseNotes: "Patchouli, Amber",
      family: "Oriental, Woody",
    }),
  ],
};

describe("two products side by side (G72)", () => {
  it("puts what differs side by side and writes what both share once, across both columns", () => {
    render(<ComparisonTable comparison={comparison} />);
    const table = screen.getByRole("table", {
      name: "SHAGHAF (M) and SHAGHAF OUD side by side",
    });
    const rows = within(table).getAllByRole("row");
    const byLabel = (label: string) =>
      rows.find(
        (r) => within(r).queryByRole("rowheader")?.textContent === label,
      );

    const top = byLabel("Top notes")!;
    expect(
      within(top)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["Lemon, Lavender", "Saffron, Oud"]);
    expect(top).toHaveAttribute("data-differs");

    // Shared: once, not twice.
    const base = byLabel("Base notes")!;
    expect(
      within(base)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["Patchouli, Amber"]);
    expect(base).not.toHaveAttribute("data-differs");
    expect(within(byLabel("Size")!).getAllByRole("cell")).toHaveLength(1);
    // Stock is on the cards above, not a row of the table (user review 3 Dec).
    expect(byLabel("Availability")).toBeFalsy();

    // One product has heart notes, the other none: a dash, not an invented value.
    expect(
      within(byLabel("Heart notes")!)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    ).toEqual(["Nutgrass, Sea Notes", "–"]);
  });

  it("leaves out a fact neither product has", () => {
    render(
      <ComparisonTable
        comparison={{
          products: [
            product({ family: null }),
            product({ productId: "q", family: null }),
          ],
        }}
      />,
    );
    expect(screen.queryByText("Fragrance family")).toBeNull();
    expect(screen.queryByText("Top notes")).toBeNull();
  });

  it("draws the price with its offer, marks the cheaper one and says what stands out", () => {
    const priced: AssistantComparison = {
      products: [
        product({
          productId: "a",
          name: "Set A",
          price: 340,
          salePrice: 238,
          offerBadge: "30% off",
          about: "Three 25ml bottles",
          size: null,
        }),
        product({
          productId: "b",
          name: "Set B",
          price: 595,
          salePrice: 416.5,
          offerBadge: "30% off",
          inStock: false,
          size: null,
        }),
      ],
      verdict: [
        "Set A costs AED 178.50 less.",
        "Set B is out of stock right now.",
      ],
    };
    render(<ComparisonTable comparison={priced} />);
    const table = screen.getByRole("table");
    expect(
      within(table).getByText("Set A costs AED 178.50 less."),
    ).toBeInTheDocument();
    const price = within(table)
      .getAllByRole("row")
      .find(
        (r) => within(r).queryByRole("rowheader")?.textContent === "Price",
      )!;
    const cells = within(price).getAllByRole("cell");
    expect(cells[0]).toHaveAttribute("data-best");
    expect(cells[1]).not.toHaveAttribute("data-best");
    expect(cells[0]).toHaveTextContent("238");
    expect(cells[0].querySelector("s")).toHaveTextContent("340");
    expect(within(table).getByText("Three 25ml bottles")).toBeInTheDocument();
  });

  it("adds sizes with prices, value per 100 ml, who it suits and the perfumer", () => {
    const c: AssistantComparison = {
      products: [
        product({
          productId: "a",
          name: "A",
          sizes: ["50 ml: AED 200", "100 ml: AED 320"],
          per100: "AED 400.00 per 100 ml",
          bestFor: "Unisex · Evening",
          perfumer: "Jo",
        }),
        product({
          productId: "b",
          name: "B",
          sizes: ["100 ml: AED 250"],
          per100: "AED 250.00 per 100 ml",
          bestFor: "Men",
          perfumer: null,
        }),
      ],
    };
    render(<ComparisonTable comparison={c} />);
    const table = screen.getByRole("table");
    for (const label of ["Sizes and prices", "Value", "Best for", "Perfumer"]) {
      expect(
        within(table)
          .getAllByRole("rowheader")
          .map((h) => h.textContent),
      ).toContain(label);
    }
    expect(within(table).getByText("50 ml: AED 200")).toBeInTheDocument();
    expect(within(table).getByText("Unisex · Evening")).toBeInTheDocument();
  });
});
