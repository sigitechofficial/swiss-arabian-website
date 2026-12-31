import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchPageView } from "./SearchPageView";

const search = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));

vi.mock("@/lib/i18n/useShopCopy", async () => {
  const { englishTranslator } = await vi.importActual<typeof import("@/lib/i18n/messages")>("@/lib/i18n/messages");
  return { useShopCopy: () => englishTranslator };
});
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/search", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/analytics/siteEvents", () => ({ trackSearchResultClicked: vi.fn(), trackSearchResultsViewed: vi.fn() }));
vi.mock("@/lib/analytics/useAdEvents", () => ({ useAdSearch: vi.fn() }));
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({ useCardOffers: () => () => ({}) }));
vi.mock("@/features/wishlist/components/WishlistStatusScope", () => ({
  WishlistStatusScope: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/features/catalog/components/catalog/CatalogProductCard", () => ({ CatalogProductCard: () => <li>card</li> }));
vi.mock("@/features/catalog/components/CatalogInfiniteSentinel", () => ({ CatalogInfiniteSentinel: () => null }));
vi.mock("@/features/catalog/utils/toCatalogProduct", () => ({ toCatalogProducts: (list: unknown[]) => list }));
vi.mock("../hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => [] }));
vi.mock("../hooks/useSearchShortcuts", () => ({ useSearchShortcuts: () => [] }));
vi.mock("../hooks/useCatalogSearch", () => ({ useCatalogSearch: () => search.state }));

const found = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index}` }));

beforeEach(() => {
  search.state = { products: [], total: 0, isLoading: false, isError: false };
});

describe("search results page heading (owner, 2026-12-27)", () => {
  it("says the number of products once, with Clear on the heading's line", () => {
    search.state = { ...search.state, products: found(5), total: 5 };
    render(<SearchPageView query="Muattar" />);
    expect(screen.getAllByText("5 products")).toHaveLength(1);
    expect(screen.queryByText(/Showing/)).toBeNull();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Results for “Muattar”");
    expect(heading.parentElement).toContainElement(screen.getByRole("link", { name: "Clear" }));
  });

  it("says how many are shown while more are still to load", () => {
    search.state = { ...search.state, products: found(24), total: 60 };
    render(<SearchPageView query="oud" />);
    expect(screen.getByText("Showing 24 of 60")).toBeInTheDocument();
    expect(screen.queryByText("60 products")).toBeNull();
  });

  it("says once that it is searching", () => {
    search.state = { ...search.state, isLoading: true };
    render(<SearchPageView query="oud" />);
    expect(screen.getAllByText(/Searching/)).toHaveLength(1);
  });

  it("offers no sort and no Clear when nothing matched, and where to go on (SEARCH-ENT)", () => {
    search.state = {
      ...search.state,
      reading: {
        query: "zzzz",
        correctedQuery: null,
        relaxed: false,
        unmatchedWords: [],
        named: [],
        explore: [{ kind: "family", key: "woody", label: "Woody", productCount: 12, filterCode: null }],
      },
    };
    render(<SearchPageView query="zzzz" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nothing matched “zzzz”.");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("link", { name: "Clear" })).toBeNull();
    expect(screen.getByRole("link", { name: /Woody/ })).toHaveAttribute("href", "/products?fragranceFamily=woody");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("names a corrected spelling, left-out words and what the search names", () => {
    search.state = {
      ...search.state,
      products: found(3),
      total: 3,
      reading: {
        query: "vanila unicorn",
        correctedQuery: "vanilla unicorn",
        relaxed: true,
        unmatchedWords: ["unicorn"],
        named: [{ kind: "collection", key: "heritage", label: "Heritage", productCount: 6, filterCode: null }],
        explore: [],
      },
    };
    render(<SearchPageView query="vanila unicorn" />);
    expect(screen.getByRole("link", { name: "vanilla unicorn" })).toHaveAttribute("href", "/search?q=vanilla+unicorn");
    expect(screen.getByText(/unicorn/, { selector: "p" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Heritage/ })).toHaveAttribute("href", "/collections/heritage");
  });
});
