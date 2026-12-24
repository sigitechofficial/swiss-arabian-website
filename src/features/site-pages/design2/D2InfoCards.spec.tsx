import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/shipping" }));
vi.mock("next/image", () => ({ default: () => null }));

import { D2SectionList } from "./D2Sections";
import { parseD2Sections } from "./sitePageSections";

const t = ((key: string) => key) as never;
const raw = (layout: string) => ({
  id: "good-to-know",
  type: "INFO_CARDS",
  config: {
    layout,
    items: [
      { id: "tracking", title: "Tracking", body: "We share a tracking link by email or SMS after dispatch.", linkLabel: "Track an order", link: { type: "INTERNAL_PATH", url: "/track" } },
      { id: "plain", title: "Customs", body: "Prices include duties." },
      { id: "words-only", title: "Words only", body: "No address.", linkLabel: "Go nowhere" },
    ],
  },
});

describe("Design 2 info cards", () => {
  it.each(["columns", "grid", "list", "cards"])("%s: a card's link follows its text; a card without one has none", (layout) => {
    const sections = parseD2Sections({ sections: [raw(layout)] });
    render(<D2SectionList sections={sections} t={t} whatsappUrl={null} />);
    const link = screen.getByRole("link", { name: "Track an order" });
    expect(link.getAttribute("href")).toContain("/track");
    expect(link.closest("p")?.textContent).toBe("We share a tracking link by email or SMS after dispatch. Track an order");
    expect(screen.queryByRole("link", { name: "Go nowhere" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
