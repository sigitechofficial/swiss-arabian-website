import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/providers/MarketProvider", () => ({ useMarket: () => ({ marketId: "m1" }) }));
vi.mock("@/features/navigation", () => ({
  useNavigation: () => ({ chromeItems: [], isLoading: false }),
  chromeNavLinks: () => [],
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

import { LandingCollections } from "./LandingCollections";

describe("LandingCollections: tiles whose picture shows the title (UAE C83)", () => {
  it("shows the whole picture and keeps the title for screen readers only", () => {
    const { container } = render(
      <LandingCollections
        items={[
          {
            id: "best",
            href: "/collections/best-sellers",
            label: "Best Sellers",
            image: "https://cdn.example/BEST_SELLERS-E.webp",
            ctaLabel: "Shop Now",
            textInImage: true,
          },
        ]}
      />,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName(/Best Sellers/);
    expect(screen.getByText("Best Sellers").className).toContain("sr-only");
    // Taller on desktop; the picture's own shape on phones and tablets.
    expect(link.className).toContain(" aspect-[7/15]");
    expect(link.className).toContain("max-[1100px]:aspect-[9/13]");
    const img = container.querySelector("img");
    expect(img?.className).not.toContain("scale-[1.38]");
    expect(screen.getByText("Shop Now")).toBeInTheDocument();
  });

  it("writes the title over tiles whose picture has no words", () => {
    render(
      <LandingCollections
        items={[{ id: "him", href: "/collections/men", label: "For Him", image: "https://cdn.example/him.webp" }]}
      />,
    );
    expect(screen.getByText("For Him").className).not.toContain("sr-only");
    expect(screen.getByRole("link").className).not.toContain("aspect-[");
  });
});
