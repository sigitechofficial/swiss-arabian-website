import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMoney } from "@/lib/format/money";
import type { ProductSummary } from "../types/product";
import { CardBottles } from "./CardBottles";

const fetchScentGroup = vi.hoisted(() => vi.fn());
vi.mock("../api/catalog.service", () => ({
  fetchScentGroup,
  catalogKeys: { scentGroup: (id: string, zone: string) => ["scent-group", id, zone] },
}));
vi.mock("@/features/markets/hooks/useSelectedCatalogMarket", () => ({
  useSelectedCatalogMarket: () => ({ zoneCode: "UAE", languageCode: "en" }),
}));

vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => ({
  useProductDisplayPrice: (product: ProductSummary) => ({ now: product.price, currency: product.currency }),
}));

const perfume = {
  id: "p75",
  slug: "oud-75",
  title: "SHAGHAF OUD",
  price: 160,
  currency: "AED",
  scentGroupCode: "shaghaf-oud",
  fragranceFamilyCodes: ["oud"],
} as ProductSummary;
const oil = { ...perfume, id: "p12", slug: "oud-12", price: 100, fragranceFamilyCodes: undefined };
const bottles = (second: object = {}) => [
  { ...perfume, size: "EDP - 75ML" },
  { ...oil, size: "'- 12ML", ...second },
];

function show(product: ProductSummary, enabled = true) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CardBottles product={product} enabled={enabled}>
        {(shown, sizes) => (
          <div>
            <p data-testid="card">{`${shown.slug} ${shown.price} ${shown.fragranceFamilyCodes?.join()}`}</p>
            {sizes}
          </div>
        )}
      </CardBottles>
    </QueryClientProvider>,
  );
}
const card = () => screen.getByTestId("card").textContent;

/** Owner, 2026-12-24: the size option shows only for scents linked in the admin. */
describe("product card: the scent's bottles", () => {
  afterEach(() => {
    cleanup();
    fetchScentGroup.mockReset();
  });

  it("offers the linked bottles and draws the card for the one chosen", async () => {
    fetchScentGroup.mockResolvedValue(bottles());
    show(perfume);
    expect(await screen.findByRole("group", { name: "Bottles and sizes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^EDP 75ML/ })).toHaveAttribute("aria-pressed", "true");
    // Each with its own price.
    expect(screen.getByRole("button", { name: /^12ML/ })).toHaveTextContent(formatMoney(100, "AED"));
    fireEvent.click(screen.getByRole("button", { name: /^12ML/ }));
    // The chosen bottle's own page and price; the scent's notes stay when it has none of its own.
    expect(card()).toBe("oud-12 100 oud");
    expect(screen.getByRole("button", { name: /^12ML/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^EDP 75ML/ }));
    expect(card()).toBe("oud-75 160 oud");
  });

  it.each([
    ["sold out", { inStock: false }],
    ["not sold in this market", { isSellable: false }],
    ["without a price", { price: null }],
  ])("offers nothing when the only other bottle is %s", async (_why, second) => {
    fetchScentGroup.mockResolvedValue(bottles(second));
    show(perfume);
    await vi.waitFor(() => expect(document.querySelector("[aria-hidden]")).toBeNull());
    expect(screen.queryByRole("group")).toBeNull();
    expect(card()).toBe("oud-75 160 oud");
  });

  it("asks nothing for a product on its own, or a card for one exact product", () => {
    show({ ...perfume, scentGroupCode: null });
    cleanup();
    show(perfume, false);
    expect(screen.queryByRole("group")).toBeNull();
    expect(fetchScentGroup).not.toHaveBeenCalled();
  });
});
