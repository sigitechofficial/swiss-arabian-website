import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductSummary } from "@/features/catalog/types/product";

const fetched = vi.hoisted(() => ({
  value: { products: [] as unknown[], pending: false, live: false },
  gifts: [] as unknown[],
}));

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key} ${Object.values(values).join(" ")}` : key,
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));
vi.mock("../../hooks/useHomeCollectionProducts", () => ({
  useHomeCollectionProducts: (slug: string | null) =>
    slug === "bundles" ? fetched.value : { products: slug ? fetched.gifts : [], pending: false, live: true },
}));
vi.mock("@/features/catalog/components/catalog/CatalogProductCard", () => ({
  CatalogProductCard: ({ product }: { product: { title: string } }) => <li>{product.title}</li>,
}));
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({ useCardOffers: () => () => ({}) }));
vi.mock("@/features/wishlist/components/WishlistStatusScope", () => ({
  WishlistStatusScope: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "m1" }) }));
vi.mock("@/features/navigation", () => ({
  useNavigation: () => ({ chromeItems: [] }),
  chromeNavLinks: () => [
    { href: "/collections/bundles", label: "Bundles" },
    { href: "/collections/gifting-collection", label: "Gifting" },
  ],
}));
vi.mock("@/features/promotions/hooks/useProductDisplayPrice", () => import("@/test/displayPriceMock"));

import { CmsBundlePromotion } from "@/features/cms/components/sections/CmsBundlePromotion";
import { LandingBundleCards } from "./LandingBundleCards";
import { LandingBundleShelf } from "./LandingBundleShelf";

const bundle = (id: string, title: string, extra: Partial<ProductSummary> = {}) =>
  ({ id, slug: id, title, price: 270, currency: "AED", imageUrl: `/${id}.jpg`, ...extra }) as ProductSummary;

const harmony = bundle("harmony", "HARMONY COLLECTION", {
  markdown: { compareAtPrice: 360, percentOff: 25 },
  compareAtPrice: 360,
});

beforeEach(() => {
  fetched.value = { products: [], pending: false, live: false };
  fetched.gifts = [];
});

describe("the homepage's bundle cards", () => {
  it("shows each bundle with its name, link, price and the server's saving", () => {
    render(<LandingBundleCards products={[harmony, bundle("layali", "The Layali Collection")]} />);
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByRole("link", { name: "Harmony Collection" })).toHaveAttribute("href", "/products/harmony");
    expect(first).toHaveTextContent("270");
    expect(first).toHaveTextContent("360");
    expect(within(first).getByText("promo.percentOff 25")).toBeInTheDocument();
    // No markdown from the server: no saving is claimed.
    expect(second).not.toHaveTextContent("promo.percentOff");
  });

  it("reads the market's own bundles when none are picked, and links to its gift sets", () => {
    fetched.value = { products: [harmony], pending: false, live: true };
    render(<LandingBundleCards />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    // Beside the heading on laptops, a button under the row on phones: CSS shows one of them.
    for (const link of screen.getAllByRole("link", { name: "landing.bundles.secondary" })) {
      expect(link).toHaveAttribute("href", "/collections/gifting-collection");
    }
  });

  it("draws nothing in a market without bundles", () => {
    const { container } = render(<LandingBundleCards />);
    expect(container).toBeEmptyDOMElement();
  });

  it("the shelf holds bundles and gift sets once each, and shows either kind", () => {
    fetched.value = { products: [harmony], pending: false, live: true };
    fetched.gifts = [harmony, bundle("rose", "Rose 01 Set")];
    render(<LandingBundleShelf />);
    const names = () => screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(names()).toEqual(["HARMONY COLLECTION", "Rose 01 Set"]);
    fireEvent.click(screen.getByRole("button", { name: "search.shortcut.giftSets" }));
    expect(names()).toEqual(["Rose 01 Set"]);
    fireEvent.click(screen.getByRole("button", { name: "landing.bundles.tab" }));
    expect(names()).toEqual(["HARMONY COLLECTION"]);
  });

  it("the shelf offers no choice where the market has one kind", () => {
    fetched.gifts = [bundle("rose", "Rose 01 Set")];
    render(<LandingBundleShelf />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("the admin's layout decides: cards unless another is chosen", () => {
    fetched.value = { products: [harmony], pending: false, live: true };
    const data = { heading: "Sets", desktopImage: "/assets/bundles-hero.jpg", products: [] };
    const { rerender } = render(<CmsBundlePromotion data={data} />);
    expect(screen.getByRole("heading", { level: 2, name: "Sets" })).toBeInTheDocument();
    expect(document.querySelector('[data-bundle-section="cards"]')).not.toBeNull();
    rerender(<CmsBundlePromotion data={{ ...data, layoutVariant: "shelf" }} />);
    expect(document.querySelector('[data-bundle-section="shelf"]')).not.toBeNull();
    rerender(<CmsBundlePromotion data={{ ...data, layoutVariant: "banner" }} />);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(screen.getByAltText("Sets")).toBeInTheDocument();
  });
});
