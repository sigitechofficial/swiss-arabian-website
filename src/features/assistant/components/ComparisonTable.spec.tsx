import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ComparisonTable } from "./ComparisonTable";
import type { AssistantComparedProduct, AssistantComparison } from "../types";

const product = (over: Partial<AssistantComparedProduct>): AssistantComparedProduct => ({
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
    const table = screen.getByRole("table", { name: "SHAGHAF (M) and SHAGHAF OUD side by side" });
    const rows = within(table).getAllByRole("row");
    const byLabel = (label: string) => rows.find((r) => within(r).queryByRole("rowheader")?.textContent === label);

    const top = byLabel("Top notes")!;
    expect(within(top).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Lemon, Lavender", "Saffron, Oud"]);
    expect(top).toHaveAttribute("data-differs");

    // Shared: once, not twice.
    const base = byLabel("Base notes")!;
    expect(within(base).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Patchouli, Amber"]);
    expect(base).not.toHaveAttribute("data-differs");
    expect(within(byLabel("Size")!).getAllByRole("cell")).toHaveLength(1);
    // Stock is on the cards above, not a row of the table (user review 3 Dec).
    expect(byLabel("Availability")).toBeFalsy();

    // One product has heart notes, the other none: a dash, not an invented value.
    expect(within(byLabel("Heart notes")!).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Nutgrass, Sea Notes", "–"]);
  });

  it("leaves out a fact neither product has", () => {
    render(<ComparisonTable comparison={{ products: [product({ family: null }), product({ productId: "q", family: null })] }} />);
    expect(screen.queryByText("Fragrance family")).toBeNull();
    expect(screen.queryByText("Top notes")).toBeNull();
  });
});
