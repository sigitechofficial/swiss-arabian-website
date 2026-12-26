import { existsSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { storefrontLogo } from "@/lib/storefront/brand";

const logo = vi.hoisted(() => ({ footerSrc: undefined as string | undefined }));
vi.mock("@/lib/storefront/StorefrontHostProvider", async (original) => ({
  ...(await original<object>()),
  useStorefrontLogo: () => ({ src: "/assets/logo.png", alt: "Brand logo", name: "Brand", width: 10, height: 5, ...logo }),
}));

import { FooterLogo } from "./SiteFooter";

afterEach(() => {
  logo.footerSrc = undefined;
});

describe("footer logo", () => {
  it("shows the brand's light logo, linked to the home page", () => {
    logo.footerSrc = "/assets/sa-logo-footer.png";
    render(<FooterLogo />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/");
    expect(decodeURIComponent(screen.getByRole("img").getAttribute("src") ?? "")).toContain("/assets/sa-logo-footer.png");
  });

  it("shows nothing for a brand without a light logo (its dark one would not read on the footer)", () => {
    const { container } = render(<FooterLogo />);
    expect(container).toBeEmptyDOMElement();
  });

  it("the footer logo the brand names is a file on the site", () => {
    const { footerSrc } = storefrontLogo();
    if (footerSrc) expect(existsSync(path.join(process.cwd(), "public", footerSrc))).toBe(true);
  });
});
