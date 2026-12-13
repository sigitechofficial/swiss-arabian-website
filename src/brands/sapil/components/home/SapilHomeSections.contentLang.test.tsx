import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ContentLanguageProvider } from "@/lib/i18n/ContentLanguage";
import { contentLangProblems } from "@/test/contentLangGuard";
import { FIXTURE_HOME_SECTIONS } from "./fixtures";
import { SapilHomeSections } from "./SapilHomeSections";

const addToCart = vi.hoisted(() => vi.fn());
const settings = vi.hoisted(() => ({
  value: { zoneCode: "SAPIL_URD1", currencyCode: "AED", freeDeliveryThreshold: null as number | null, cashOnDelivery: null, priceEditTiers: [] as number[] },
}));

// The cards' automatic-discount prices (D56) come from discovery; this test is not about prices.
vi.mock("@/features/promotions/hooks/useCardOffers", () => ({
  useCardOffers: () => () => ({ promotionBadge: null, promotionLabel: null, promoPrice: null }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/cart", () => ({ useAddToCart: () => ({ addToCart, isPending: false }) }));
vi.mock("@/lib/social/brandSocialLinks", () => ({
  // The brand's profiles come from the server (UAE-G456).
  useBrandSocialLinks: () => [{ network: "instagram", url: "https://www.instagram.com/sapilperfumes", label: "Instagram", icon: null }],
}));
vi.mock("@/features/wishlist/hooks/useWishlistToggle", () => ({
  useWishlistToggle: () => ({ supported: true, inWishlist: false, isAuthenticated: false, disabled: false, toggle: vi.fn() }),
}));
vi.mock("@/features/markets/hooks/useMarketSettings", () => ({ useMarketSettings: () => settings.value }));
vi.mock("@/features/catalog/hooks/useCatalogPlp", () => ({
  useCatalogPlp: () => ({
    products: [
      { id: "1", slug: "a", title: "Nancy Pink", price: 15, currency: "AED", imageUrl: "/a.png" },
      { id: "2", slug: "b", title: "Berry Crush", price: 63, currency: "AED", imageUrl: "/b.png" },
    ],
    pagination: { page: 1, limit: 24, total: 2, totalPages: 1 },
    facets: null,
  }),
}));
const films = vi.hoisted(() => ({ value: [] as unknown[] }));
vi.mock("@/features/merchandising", () => ({
  useFragranceNotes: () => ({ tiles: [{ code: "vanilla", name: "Vanilla", imageUrl: null, sortOrder: 1, fragranceFamily: "vanilla" }], sectionTitle: "", isReady: true }),
  useShopableVideo: () => ({ slides: films.value, sectionTitle: "", isReady: true }),
}));


// B18-1: a homepage the CMS serves in its fallback language. The editor's text reads in its own
// language and direction; the shop's own labels keep the page's. A third language for the page (fr).
describe("Sapil home in the CMS fallback language", () => {
  it("marks every piece of the editor's text with the content's language, and nothing else", () => {
    const { container } = render(
      <div lang="fr" dir="ltr" data-page="">
        <ContentLanguageProvider contentLocale="ar" pageLocale="fr">
          <SapilHomeSections sections={FIXTURE_HOME_SECTIONS} />
        </ContentLanguageProvider>
      </div>,
    );
    const root = container.querySelector<HTMLElement>("[data-page]")!;
    const problems = contentLangProblems(root, FIXTURE_HOME_SECTIONS, "ar");
    expect(problems.checked).toBeGreaterThan(20);
    expect(problems.unmarked).toEqual([]);
    // Nothing but the editor's text is marked: shop labels, prices and catalog names keep the page's.
    expect(problems.strays).toEqual([]);
  });
});
