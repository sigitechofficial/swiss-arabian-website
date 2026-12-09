import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CmsHeroSlider } from "./CmsHeroSlider";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string) => key,
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

/**
 * C81: on phones the hero showed the desktop banner cropped (the slide's phone banner was dropped)
 * with the house "East Meets West" words drawn over banners that carry their own.
 */
describe("CmsHeroSlider on phones (C81)", () => {
  const data = {
    slides: [
      {
        id: "winter",
        desktopImage: "/assets/storefront/winter-desktop.jpg",
        mobileImage: "/assets/storefront/winter-phone.jpg",
        altText: "Our new winter creations",
      },
    ],
  };

  it("uses the slide's phone banner up to 700 px wide", () => {
    const { container } = render(<CmsHeroSlider data={data} />);
    const source = container.querySelector(
      'source[media="(max-width: 700px)"]',
    );
    expect(source?.getAttribute("srcset")).toContain("winter-phone.jpg");
    expect(container.querySelector("img")?.getAttribute("src")).toContain(
      "winter-desktop.jpg",
    );
  });

  it("draws no house words over a banner when the admin wrote none, and keeps a hidden name", () => {
    const { container } = render(<CmsHeroSlider data={data} />);
    for (const key of [
      "landing.hero.eyebrow",
      "landing.hero.lead",
      "landing.hero.primary",
      "landing.hero.secondary",
    ]) {
      expect(container.textContent).not.toContain(key);
    }
    const title = container.querySelector("#heroTitle");
    expect(title?.className).toContain("sr-only");
    expect(title?.textContent).toBe("Our new winter creations");
  });

  it("shows the words the admin wrote", () => {
    const { container } = render(
      <CmsHeroSlider
        data={{
          ...data,
          heading: "Winter 2026",
          subheading: "Five new scents",
        }}
      />,
    );
    expect(container.querySelector("#heroTitle")?.textContent).toBe(
      "Winter 2026",
    );
    expect(container.textContent).toContain("Five new scents");
  });
});
