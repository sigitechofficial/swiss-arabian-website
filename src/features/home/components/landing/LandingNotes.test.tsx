import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LandingNotes } from "./LandingNotes";

const state = vi.hoisted(() => ({ locale: "en" }));

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, className, children }: { href: string; className?: string; children?: React.ReactNode }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => state.locale }));
vi.mock("@/lib/site/SiteIntegrationsProvider", () => ({
  useSiteIntegrations: () => ({
    fragranceFamilies: { fresh: { en: "Fresh", ar: "منعش" }, floral: { en: "Floral", ar: "زهري" } },
  }),
}));
vi.mock("@/features/merchandising", () => ({
  useFragranceNotes: () => ({
    isReady: true,
    sectionTitle: "Shop By Scent Family",
    tiles: [
      { code: "fresh", name: "Fresh", fragranceFamily: "fresh", imageUrl: "https://cdn.test/fresh.webp", sortOrder: 0 },
      { code: "floral", name: "Floral", fragranceFamily: "floral", imageUrl: "https://cdn.test/floral.webp", sortOrder: 1 },
      { code: "oud", name: "Oud", fragranceFamily: "oud", imageUrl: null, sortOrder: 2 },
    ],
  }),
}));
vi.mock("@/lib/layout/dragScroll", () => ({ useDragStrip: () => [{ current: null }, () => undefined] }));
vi.mock("./RailArrows", () => ({ RailArrows: () => null }));
vi.mock("@/components/ui/SizedImage", () => ({
  SizedImage: ({ src }: { src: string }) => <span data-src={src} />,
}));

// The owner, 2026-12-30: the scent families are photo cards (the approved display); the pictures carry
// no words, the page prints each family's name on its card in the shopper's language.
describe("shop by scent family cards", () => {
  beforeEach(() => {
    state.locale = "en";
  });

  it("prints each family's name on its card, in English on an English page", () => {
    const { container } = render(<LandingNotes />);
    const labels = [...container.querySelectorAll("li a > span:last-child")].map((el) => el.textContent);
    expect(labels).toEqual(["Fresh", "Floral", "Oud"]);
  });

  it("prints the brand's Arabic names on an Arabic page, the tile's own name where the list has none", () => {
    state.locale = "ar";
    const { container } = render(<LandingNotes />);
    const labels = [...container.querySelectorAll("li a > span:last-child")].map((el) => el.textContent);
    expect(labels).toEqual(["منعش", "زهري", "Oud"]);
  });

  it("shows the card picture whole (no round crop) and links to the family's products", () => {
    const { container } = render(<LandingNotes />);
    const art = container.querySelector("li a > span");
    expect(art?.className).not.toContain("rounded-full");
    expect(art?.className).toContain("object-contain");
    expect(container.querySelector("li a")?.getAttribute("href")).toContain("fresh");
  });
});
