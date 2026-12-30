import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogAbout, CatalogHero } from "./CatalogHero";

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

describe("a banner taller than it is wide", () => {
  const art = { ...meta, heroImageMobile: undefined, heroSize: { width: 450, height: 650, mobileWidth: null, mobileHeight: null } };
  it("stands beside the title, not across the page", () => {
    const { container } = render(<CatalogHero meta={art as never} heroAlt="Heritage" />);
    expect(container.querySelector("picture")).toBeNull();
    const heading = container.querySelector("#collection-heading");
    expect(container.querySelector("img")?.parentElement?.contains(heading)).toBe(true);
  });
});

// The HTML cleaner is loaded only for a description written as HTML (page size, 2026-12-23).
describe("collection description", () => {
  it("shows an HTML description formatted and cleaned, with Read more when it is long", async () => {
    const tall = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
    try {
      const intro = '<p onclick="x()">Rich <strong>oud</strong></p><script>alert(1)</script>';
      const { container, findByRole } = render(<CatalogHero meta={{ ...meta, intro } as never} heroAlt="" />);
      await waitFor(() =>
        expect(container.querySelector("#collection-intro")?.innerHTML).toBe("<p>Rich <strong>oud</strong></p>"),
      );
      expect(await findByRole("button", { name: "catalog.intro.more" })).toBeTruthy();
    } finally {
      tall.mockRestore();
    }
  });

  it("shows plain text at once", () => {
    const { container } = render(<CatalogHero meta={{ ...meta, intro: "Rich oud" } as never} heroAlt="" />);
    expect(container.querySelector("#collection-intro")?.textContent).toBe("Rich oud");
  });
});

// Dev QA 2026-12-12: on phones the next slide showed at the side, and slide 2 was described
// by slide 1's text.
describe("collection banner slideshow", () => {
  const slide = (image: string, imageAlt: string | null) => ({
    image,
    imageWidth: 1600,
    imageHeight: 400,
    imageTablet: null,
    imageTabletWidth: null,
    imageTabletHeight: null,
    imageMobile: null,
    imageMobileWidth: null,
    imageMobileHeight: null,
    imageAlt,
    href: null,
  });
  const withSlides = {
    ...meta,
    heroSlides: [slide("https://cdn.test/1.jpg", "Oud week"), slide("https://cdn.test/2.jpg", null)],
  };

  it("goes edge to edge on phones as a whole, never one slide wider than its place", () => {
    const { container } = render(<CatalogHero meta={withSlides as never} heroAlt="Oud week" />);
    const section = container.querySelector("section[aria-roledescription]");
    expect(section?.className).toContain("-mx-");
    for (const picture of Array.from(container.querySelectorAll("section picture"))) {
      expect(picture.className).not.toContain("-mx-");
    }
  });

  it("describes a slide without its own text by the collection name", () => {
    const { container } = render(<CatalogHero meta={withSlides as never} heroAlt="Oud week" />);
    const alts = Array.from(container.querySelectorAll("section img")).map((img) => img.getAttribute("alt"));
    expect(alts).toEqual(["Oud week", "Perfumes"]);
  });
});

// Dev QA 2026-12-12: under a wide banner the description was cream text on the cream page.
describe("title panel under a wide banner", () => {
  it("draws the description in the page's text colour, not the dark panel's cream", () => {
    const { container } = render(
      <CatalogHero meta={{ ...meta, intro: "Luxurious scented oils." } as never} heroAlt="Perfumes" />,
    );
    const intro = container.querySelector("#collection-intro");
    expect(intro?.className).toContain("text-[var(--ink-2)]");
    expect(intro?.className).not.toContain("rgba(250,246,238");
  });

  it("keeps the cream text on the dark panel when there is no wide banner", () => {
    const { container } = render(
      <CatalogHero meta={{ ...meta, wide: false, intro: "Luxurious scented oils." } as never} heroAlt="Perfumes" />,
    );
    expect(container.querySelector("#collection-intro")?.className).toContain("rgba(250,246,238");
  });
});

// The owner, Azure dev 2026-12-30: the collection's description goes to the end of the page, above
// the footer; the title stays under the banner.
describe("collection description at the end of the page", () => {
  const withIntro = { ...meta, intro: "The Harmony Collection stands as an ode." };

  it("keeps the title at the top and leaves the description out of it", () => {
    const { container } = render(<CatalogHero meta={withIntro as never} heroAlt="Harmony" introAtEnd />);
    expect(container.querySelector("#collection-intro")).toBeNull();
    const h1 = container.querySelector("h1");
    expect(h1?.textContent).toBe("Perfumes");
    expect(h1?.className).not.toContain("sr-only");
  });

  it("draws only the whole description at the end, no second title", () => {
    const { container } = render(<CatalogAbout meta={withIntro as never} />);
    expect(container.querySelector("h1, h2")).toBeNull();
    const intro = container.querySelector("#collection-intro");
    expect(intro?.textContent).toContain("ode");
    expect(intro?.className).not.toContain("line-clamp");
    expect(container.querySelector("button")).toBeNull();
  });

  it("draws nothing at the end when there is no description", () => {
    expect(render(<CatalogAbout meta={meta as never} />).container.innerHTML).toBe("");
  });
});
