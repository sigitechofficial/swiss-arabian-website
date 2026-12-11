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
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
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
    // The section is named by its heading (UAE-G880: a heading, with a per-instance id).
    const section = container.querySelector("section[aria-labelledby]");
    const title = container.querySelector(`h2#${CSS.escape(section?.getAttribute("aria-labelledby") ?? "")}`);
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
    expect(container.querySelector("section[aria-labelledby] h2")?.textContent).toBe(
      "Winter 2026",
    );
    expect(container.textContent).toContain("Five new scents");
  });
});

/** C64: on the live store the hero is pictures only and each picture opens its own page. */
describe("CmsHeroSlider slide links (C64)", () => {
  it("makes the whole picture a link to the slide's page, named by its alt text", () => {
    const { container } = render(
      <CmsHeroSlider
        data={{
          slides: [
            {
              id: "winter",
              desktopImage: "/assets/storefront/winter-desktop.jpg",
              altText: "Our new winter creations",
              link: {
                type: "COLLECTION",
                referenceId: "c-1",
                href: "/collections/new-launches",
              },
            },
          ],
        }}
      />,
    );
    const link = container.querySelector(
      'a[aria-label="Our new winter creations"]',
    );
    expect(link?.getAttribute("href")).toBe("/collections/new-launches");
    // Pictures only: no "Shop now" button drawn over a banner without words.
    expect(container.textContent).not.toContain("Shop now");
  });

  it("a slide without a link is a plain picture", () => {
    const { container } = render(
      <CmsHeroSlider
        data={{
          slides: [
            {
              id: "welcome",
              desktopImage: "/assets/storefront/welcome.jpg",
              altText: "WELCOME10",
            },
          ],
        }}
      />,
    );
    expect(container.querySelector("a[aria-label]")).toBeNull();
  });
});

/** QA-33: on a tablet the 80%-of-screen hero cut ~70% off a 3840x1000 banner and its printed words. */
describe("CmsHeroSlider in the artwork's shape (QA-33)", () => {
  const slide = {
    id: "winter",
    desktopImage: "/assets/storefront/winter-desktop.jpg",
    mobileImage: "/assets/storefront/winter-phone.jpg",
    altText: "Our new winter creations",
    desktopImageSize: { width: 3840, height: 1000 },
    mobileImageSize: { width: 535, height: 690 },
  };
  const section = (container: HTMLElement) => container.querySelector("section")!;

  it("takes the desktop and phone artwork shapes when the banners carry their own words", () => {
    const { container } = render(<CmsHeroSlider data={{ slides: [slide] }} />);
    const el = section(container);
    expect(el.style.getPropertyValue("--hero-art-wide")).toBe("3840 / 1000");
    expect(el.style.getPropertyValue("--hero-art-phone")).toBe("535 / 690");
    expect(el.className).toContain("aspect-[var(--hero-art-wide)]");
    expect(el.className).not.toContain("min-h-[calc(80dvh");
  });

  it("keeps the usual phone height when the phone art's size is unknown", () => {
    const { container } = render(
      <CmsHeroSlider data={{ slides: [{ ...slide, mobileImageSize: null }] }} />,
    );
    const el = section(container);
    expect(el.style.getPropertyValue("--hero-art-phone")).toBe("");
    expect(el.className).toContain("min-[701px]:aspect-[var(--hero-art-wide)]");
    expect(el.className).toContain("max-[700px]:h-[calc(80dvh");
  });

  it("keeps the photo hero when the hero has words of its own", () => {
    const { container } = render(
      <CmsHeroSlider data={{ heading: "East meets West", slides: [slide] }} />,
    );
    const el = section(container);
    expect(el.style.getPropertyValue("--hero-art-wide")).toBe("");
    expect(el.className).toContain("min-h-[calc(80dvh");
  });

  it("follows the first banner with a known size when the first has none", () => {
    const unsized = { ...slide, id: "a", desktopImageSize: undefined, mobileImageSize: undefined };
    const { container } = render(<CmsHeroSlider data={{ slides: [unsized, { ...slide, id: "b" }] }} />);
    expect(section(container).style.getPropertyValue("--hero-art-wide")).toBe("3840 / 1000");
  });

  it("keeps the usual height when no size is known", () => {
    const { container } = render(
      <CmsHeroSlider
        data={{ slides: [{ ...slide, desktopImageSize: undefined, mobileImageSize: undefined }] }}
      />,
    );
    expect(section(container).className).toContain("min-h-[calc(80dvh");
  });
});
