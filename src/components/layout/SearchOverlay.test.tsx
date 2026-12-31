import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SearchOverlay } from "./SearchOverlay";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ children, ...props }: React.ComponentProps<"a">) => <a {...props}>{children}</a>,
}));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("@/features/search/hooks/useSearchShortcuts", () => ({ useSearchShortcuts: () => [] }));
vi.mock("@/features/catalog/components/ShopperPrice", () => ({ ShopperPrice: () => <span>AED 1</span> }));
const goToNamed = vi.fn();

/** The hook with a real active index, as the overlay drives it. */
vi.mock("@/features/search/hooks/useHeaderSearch", () => ({
  useHeaderSearch: () => {
    const [activeIndex, setActiveIndex] = useState(-1);
    return {
      open: true,
      setOpen: vi.fn(),
      query: "oud",
      setQuery: vi.fn(),
      activeIndex,
      setActiveIndex,
      hits: [
        { id: "p1", slug: "oud-01", title: "OUD 01", formatLabel: "50ML", price: 250 },
        { id: "p2", slug: "oud-07", title: "OUD 07", formatLabel: "EDP - 50ML", price: 250 },
      ],
      search: { total: 46 },
      completions: [
        { query: "oud 01", count: 1 },
        { query: "oud 07", count: 1 },
        { query: "oud royale", count: 2 },
        { query: "oud malaki", count: 1 },
      ],
      named: [
        { kind: "family", key: "oud", label: "Oud", productCount: 7, filterCode: null },
        { kind: "note", key: "oud", label: "Oud", productCount: 4, filterCode: null },
        { kind: "collection", key: "oriental-oud", label: "Oriental Oud", productCount: 3, filterCode: null },
      ],
      reading: { query: "oud", correctedQuery: null, relaxed: false, unmatchedWords: [], named: [], explore: [] },
      hasQuery: true,
      searching: false,
      noMatches: false,
      failed: false,
      goToResults: vi.fn(),
      goToHit: vi.fn(),
      goToNamed,
    };
  },
}));

/** Owner 2026-12-31: products first, then one "Shop by" row; the arrows follow the order shown. */
describe("SearchOverlay", () => {
  it("lists three ways to finish the words, the products, then Shop by (Oud once, to the family)", () => {
    render(<SearchOverlay />);
    const options = screen.getAllByRole("option").map((o) => o.id);
    expect(options).toEqual([
      "ai-search-q-0",
      "ai-search-q-1",
      "ai-search-q-2",
      "ai-search-hit-p1",
      "ai-search-hit-p2",
      "ai-search-n-family-oud",
      "ai-search-n-collection-oriental-oud",
    ]);
    expect(screen.getByRole("group", { name: "search.drop.shopBy" })).toHaveTextContent("OudOriental Oud");
    const field = screen.getByPlaceholderText("search.overlay.placeholder");
    for (let i = 0; i < 6; i += 1) fireEvent.keyDown(field, { key: "ArrowDown" });
    expect(field).toHaveAttribute("aria-activedescendant", "ai-search-n-family-oud");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(goToNamed).toHaveBeenCalledWith(expect.objectContaining({ kind: "family", key: "oud" }));
  });
});
