import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogHero } from "./CatalogHero";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children }: { href: string; children?: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const meta = {
  eyebrow: "",
  title: "Perfumes",
  titleEm: "",
  description: "",
  heroImage: "/assets/storefront/perfumes-desktop.webp",
  heroImageMobile: "/assets/storefront/perfumes-mobile.webp",
  heroSize: { width: 3840, height: 1000, mobileWidth: 536, mobileHeight: 690 },
  wide: true,
};

// QA-36 (the owner: "get the mobile image back"): phones showed the wide banner squeezed to ~98px.
describe("collection banner on phones (QA-36)", () => {
  it("uses the store's phone banner, in its own shape, up to 767px", () => {
    const { container } = render(<CatalogHero meta={meta as never} heroAlt="Perfumes" />);
    const source = container.querySelector('source[media="(max-width: 767px)"]');
    expect(source?.getAttribute("srcset")).toContain("perfumes-mobile");
    expect(source?.getAttribute("width")).toBe("536");
    expect(source?.getAttribute("height")).toBe("690");
  });

  it("shows the wide banner on phones only when there is no phone banner", () => {
    const { container } = render(
      <CatalogHero meta={{ ...meta, heroImageMobile: undefined } as never} heroAlt="Perfumes" />,
    );
    expect(container.querySelector("source")).toBeNull();
  });
});
