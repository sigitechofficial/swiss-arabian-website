import { describe, expect, it } from "vitest";
import { getBrandConfig } from "@/lib/brand";
import { webAppManifest } from "./webAppManifest";

describe("web app manifest (UAE-G879)", () => {
  it("carries the brand's name, colours and icons and opens at the address's root", () => {
    const brand = getBrandConfig("uae.swissarabian.com");
    const manifest = webAppManifest(brand);
    expect(manifest).toMatchObject({
      name: "Swiss Arabian",
      short_name: "Swiss Arabian",
      lang: "en",
      start_url: "/",
      scope: "/",
      display: "minimal-ui",
      theme_color: brand.appColors.theme,
      background_color: brand.appColors.background,
    });
    expect(manifest.icons).toEqual(brand.icons.appIcons);
  });
});
