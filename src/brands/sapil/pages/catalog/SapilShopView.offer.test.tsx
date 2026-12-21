import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";

// O5: Sapil's shop as an offer's product list (`/products?offer=<code>`).
const listing = vi.hoisted(() => ({ value: {} as Record<string, unknown>, source: null as unknown, keep: null as unknown }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/~UAE/products",
  useSearchParams: () => new URLSearchParams("offer=HOME50"),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("../../fonts", () => ({ sapilFontFamilies: {}, sapilFontVariables: "" }));
vi.mock("@/features/cart", () => ({ useAddToCart: () => ({ addToCart: vi.fn() }) }));
vi.mock("@/features/catalog/hooks/useMarketDocument", () => ({ useMarketDocument: () => ({ data: null }) }));
vi.mock("@/features/markets/hooks/useMarketMerchSettings", () => ({
  useMarketMerchSettings: () => ({ priceEditTiers: [], delivery: null }),
}));
vi.mock("@/features/markets/hooks/useMarketCurrency", () => ({ useMarketCurrency: () => "AED" }));
vi.mock("@/features/merchandising/hooks/useCollectionSummaries", () => ({ useCollectionSummaries: () => ({ collections: [] }) }));
vi.mock("@/features/promotions/hooks/usePromotionDiscovery", () => ({ usePromotionDiscovery: () => ({ data: null }) }));
vi.mock("../../components/catalog/useSapilListing", () => ({
  useSapilListing: (input: { source: unknown; keep: unknown }) => {
    listing.source = input.source;
    listing.keep = input.keep;
    return listing.value;
  },
}));

import { SapilShopView } from "./SapilListingViews";

const base = {
  products: [],
  loading: false,
  loadFailed: false,
  retry: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
  nextHref: null,
  fetchNextPage: vi.fn(),
  hasFilters: false,
  total: 4,
  fromPrice: null,
  money: (n: number) => `AED ${n}`,
  toolbar: { facets: [], sorts: [], sort: "", onToggle: vi.fn(), onClearFacet: vi.fn(), onClearAll: vi.fn(), onSort: vi.fn() },
};

async function show() {
  const messages = await loadSapilMessages("en");
  return render(
    <SapilCopyProvider messages={messages}>
      <SapilShopView listingQuery={{ page: 1 }} offerCode="HOME50" />
    </SapilCopyProvider>,
  );
}

describe("SapilShopView as an offer's product list (O5)", () => {
  afterEach(cleanup);

  it("lists the offer's products under its own words, keeps the offer on every change, and is not indexed", async () => {
    listing.value = {
      ...base,
      offer: { campaignCode: "HOME50", publicTitle: "Home fragrances 50% off", shortMessage: "On candles and diffusers.", badge: "50% off", endsAt: null },
      offerEnded: false,
    };
    await show();
    expect(listing.source).toEqual({ kind: "offer", code: "HOME50" });
    expect(listing.keep).toEqual({ offer: "HOME50" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Home fragrances 50% off");
    expect(screen.getByText("On candles and diffusers.")).toBeInTheDocument();
    // The way back: Home › Shop › the offer.
    expect(screen.getByRole("link", { name: "Shop" }).getAttribute("href")).toMatch(/\/products$/);
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, follow");
  });

  it("an offer that is not offered here says so, with the way back to every fragrance", async () => {
    listing.value = {
      ...base,
      offer: null,
      offerEnded: true,
      offerUnavailable: { reason: "NOT_IN_MARKET", publicTitle: "Summer edit", endsAt: null, path: null },
    };
    await show();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Summer edit isn't available in your market.");
    expect(screen.getByRole("link", { name: "Shop all fragrances" }).getAttribute("href")).toMatch(/\/products$/);
  });
});
