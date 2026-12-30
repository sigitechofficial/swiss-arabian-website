import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NotesJourney } from "./NotesJourney";

const t = ((key: string) => key) as never;

describe("NotesJourney (product page notes)", () => {
  const rows = [
    { layer: "top" as const, notes: ["Bergamot", "Strawberry"] },
    { layer: "heart" as const, notes: ["Vanilla"] },
    { layer: "base" as const, notes: ["Tonka"] },
  ];

  it("is collapsible and starts closed; the title row opens the three layers (owner 2026-12-30)", () => {
    const { container } = render(<NotesJourney rows={rows} photos={[]} t={t} />);
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);
    expect(screen.getByRole("heading", { name: "product.journeyTitle" })).toBeInTheDocument();
    fireEvent.click(container.querySelector("summary")!);
    expect(details?.open).toBe(true);
    expect(screen.getAllByText("Bergamot").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tonka").length).toBeGreaterThan(0);
  });

  it("shows nothing when the product has no notes", () => {
    const { container } = render(<NotesJourney rows={[]} photos={[]} t={t} />);
    expect(container).toBeEmptyDOMElement();
  });
});
