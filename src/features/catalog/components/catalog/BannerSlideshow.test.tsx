import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mapBannerSlides, type CatalogBannerSlide } from "../../api/catalog.service";
import { BannerSlideshow, BANNER_PHONE_MEDIA, BANNER_TABLET_MEDIA } from "./BannerSlideshow";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, params?: Record<string, unknown>) =>
    params ? `${key} ${JSON.stringify(params)}` : key,
}));
vi.mock("@/lib/i18n/LocaleLink", () => ({
  LocaleLink: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={`/en${href}`} className={className}>{children}</a>
  ),
}));

const slide = (over: Partial<CatalogBannerSlide>): CatalogBannerSlide => ({
  image: "https://cdn.test/desktop.jpg",
  imageWidth: null,
  imageHeight: null,
  imageTablet: null,
  imageTabletWidth: null,
  imageTabletHeight: null,
  imageMobile: null,
  imageMobileWidth: null,
  imageMobileHeight: null,
  imageAlt: null,
  href: null,
  ...over,
});

const sources = () =>
  Array.from(document.querySelectorAll("source")).map((s) => [s.getAttribute("media"), s.getAttribute("srcset")]);

describe("mapBannerSlides", () => {
  it("keeps https or site-path art and links only", () => {
    const mapped = mapBannerSlides([
      { image: "https://cdn.test/a.jpg", imageTablet: "javascript:x", href: "//evil.test" },
      { image: "http://insecure.test/b.jpg" },
      { image: "/media/c.jpg", href: "/collections/oud", imageWidth: 1600 },
    ]);
    expect(mapped.map((s) => s.image)).toEqual(["https://cdn.test/a.jpg", "/media/c.jpg"]);
    expect(mapped[0].imageTablet).toBeNull();
    expect(mapped[0].href).toBeNull();
    expect(mapped[1].href).toBe("/collections/oud");
    expect(mapped[1].imageWidth).toBe(1600);
    expect(mapBannerSlides(null)).toEqual([]);
  });
});

describe("BannerSlideshow", () => {
  afterEach(() => cleanup());

  it("one slide: phone, tablet and desktop art by screen width, eager, with its link", () => {
    render(
      <BannerSlideshow
        slides={[slide({ imageTablet: "https://cdn.test/tablet.jpg", imageMobile: "https://cdn.test/phone.jpg", href: "/collections/oud", imageAlt: "Oud" })]}
        fallbackAlt="Collection"
        sizes="100vw"
      />,
    );
    expect(sources()).toEqual([
      [BANNER_PHONE_MEDIA, "https://cdn.test/phone.jpg"],
      [BANNER_TABLET_MEDIA, "https://cdn.test/tablet.jpg"],
    ]);
    const img = screen.getByRole("img", { name: "Oud" });
    expect(img.getAttribute("loading")).toBe("eager");
    expect(img.closest("a")?.getAttribute("href")).toBe("/en/collections/oud");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("a phone without its own art gets the desktop art, not the tablet shape", () => {
    render(
      <BannerSlideshow slides={[slide({ imageTablet: "https://cdn.test/tablet.jpg" })]} fallbackAlt="C" sizes="100vw" />,
    );
    expect(sources()).toEqual([
      [BANNER_PHONE_MEDIA, "https://cdn.test/desktop.jpg"],
      [BANNER_TABLET_MEDIA, "https://cdn.test/tablet.jpg"],
    ]);
  });

  it("two or more: a slideshow with arrows and a dot per slide; only the first loads eagerly", () => {
    render(
      <BannerSlideshow
        slides={[slide({ imageAlt: "One" }), slide({ image: "https://cdn.test/two.jpg", imageAlt: "Two" })]}
        fallbackAlt="C"
        sizes="100vw"
      />,
    );
    expect(screen.getByRole("region", { name: "catalog.banner.slides" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "catalog.banner.previous" })).toBeTruthy();
    const dots = screen.getAllByRole("button", { name: /catalog.banner.goTo/ });
    expect(dots).toHaveLength(2);
    expect(dots[0].getAttribute("aria-current")).toBe("true");
    const imgs = Array.from(document.querySelectorAll("img"));
    expect(imgs.map((img) => img.getAttribute("loading"))).toEqual(["eager", "lazy"]);
    // Off-screen slides are hidden from assistive tech and focus.
    const groups = document.querySelectorAll('[aria-roledescription="catalog.banner.slide"]');
    expect(groups[1].getAttribute("aria-hidden")).toBe("true");
    fireEvent.click(dots[1]);
    expect(dots[1].getAttribute("aria-current")).toBe("true");
    expect(dots[0].getAttribute("aria-current")).toBeNull();
    // The shopper can stop the moving on, and start it again.
    const pause = screen.getByRole("button", { name: "catalog.banner.pause" });
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "catalog.banner.play" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows nothing without slides", () => {
    const { container } = render(<BannerSlideshow slides={[]} fallbackAlt="C" sizes="100vw" />);
    expect(container.innerHTML).toBe("");
  });
});
