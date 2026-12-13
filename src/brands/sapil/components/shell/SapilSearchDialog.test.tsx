import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUiStore } from "@/stores/useUiStore";
import { SapilSearchDialog } from "./SapilSearchDialog";

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/~UAE", useRouter: () => ({ push }) }));
vi.mock("@/lib/brand", async (orig) => {
  const actual = await orig<typeof import("@/lib/brand")>();
  const { sapil } = await import("@/lib/brand/brands/sapil");
  return { ...actual, getBrand: () => ({ ...sapil, integrations: {} }) };
});
const newest = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock("@/features/search/hooks/useNewLaunchesPreview", () => ({ useNewLaunchesPreview: () => newest.list }));
vi.mock("@/features/search/hooks/useCatalogSearch", () => ({
  useCatalogSearch: () => ({ items: [], total: 0, isLoading: false, isFetching: false, isError: false, tooShort: false }),
}));
// D56: one discovery request for the sheet's cards; each card gets its automatic-discount price.
const offers = vi.hoisted(() => ({ ids: [] as string[][], promo: {} as Record<string, number> }));
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({
  useCardOffers: (ids: string[]) => {
    offers.ids.push(ids);
    return (id: string) => ({ promotionBadge: null, promotionLabel: null, promoPrice: offers.promo[id] ?? null });
  },
}));
vi.mock("../product", () => ({
  SapilProductCard: ({ product, promoPrice }: { product: { title: string }; promoPrice?: number | null }) => (
    <article data-promo-price={promoPrice ?? undefined}>{product.title}</article>
  ),
}));

const chips = [
  { id: "a", label: "The Scent Society", href: "/collections/the-scent-society", color: "peach" as const },
  { id: "b", label: "Zeyn", href: "/collections/zeyn", color: "sky" as const },
  { id: "s", label: "Under ⃃99", href: "/products?under=99", color: "sand" as const, sale: true },
];

beforeEach(() => {
  window.localStorage.clear();
  newest.list = [];
  offers.ids = [];
  offers.promo = {};
  useUiStore.getState().setSearchOpen(true);
});
afterEach(() => {
  cleanup();
  useUiStore.getState().setSearchOpen(false);
});

describe("Sapil search: an empty field is a place to start (owner 2026-12-13)", () => {
  it("offers the market's quick links as pastel chips, the sale chip outlined", () => {
    render(<SapilSearchDialog quickLinks={chips} />);
    const popular = screen.getByRole("region", { name: "Popular right now" });
    expect(within(popular).getByRole("link", { name: "Zeyn" })).toHaveAttribute("href", expect.stringContaining("/collections/zeyn"));
    expect(within(popular).getByRole("link", { name: "The Scent Society" }).getAttribute("style")).toContain("var(--sapil-p-peach)");
    expect(within(popular).getByRole("link", { name: "Under ⃃99" }).getAttribute("style")).toBeNull();
  });

  it("lists recent searches, and one opens its results", () => {
    window.localStorage.setItem("sa-recent-searches", JSON.stringify(["oud", "vanilla"]));
    render(<SapilSearchDialog quickLinks={chips} />);
    const recent = screen.getByRole("region", { name: "Recent searches" });
    expect(within(recent).getAllByRole("button")).toHaveLength(2);
    fireEvent.click(within(recent).getByRole("button", { name: /vanilla/ }));
    expect(push).toHaveBeenCalledWith(expect.stringContaining("q=vanilla"));
  });

  it("shows the brand's own New in collection, with See all to it (never another brand's slug)", () => {
    newest.list = [
      { id: "1", slug: "rave", title: "Rave for Her", price: 40, currency: "AED" },
      { id: "2", slug: "berry", title: "Berry Crush", price: 63, currency: "AED" },
    ];
    render(<SapilSearchDialog quickLinks={chips} />);
    const fresh = screen.getByRole("region", { name: "New in" });
    expect(within(fresh).getByText("Rave for Her")).toBeInTheDocument();
    expect(within(fresh).getByRole("link", { name: "See all" })).toHaveAttribute("href", expect.stringContaining("/collections/new-arrivals"));
  });

  it("passes each card its automatic-discount price from one discovery request (D56)", () => {
    newest.list = [
      { id: "1", slug: "rave", title: "Rave for Her", price: 40, currency: "AED" },
      { id: "2", slug: "amber", title: "Perfume Amber", price: 180, currency: "AED" },
    ];
    offers.promo = { "2": 162 };
    render(<SapilSearchDialog quickLinks={chips} />);
    const fresh = screen.getByRole("region", { name: "New in" });
    expect(within(fresh).getByText("Perfume Amber")).toHaveAttribute("data-promo-price", "162");
    expect(within(fresh).getByText("Rave for Her")).not.toHaveAttribute("data-promo-price");
    expect(offers.ids.at(-1)).toEqual(["1", "2"]);
  });

  it("a market with no quick links and nothing new still gives the hint, nothing empty", () => {
    render(<SapilSearchDialog />);
    expect(screen.queryByRole("region", { name: "Popular right now" })).toBeNull();
    expect(screen.queryByRole("region", { name: "New in" })).toBeNull();
    expect(screen.getByText(/Type a name, a note or a collection/)).toBeInTheDocument();
  });
});
