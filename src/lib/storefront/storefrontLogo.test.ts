import { describe, expect, it } from "vitest";
import { storefrontLogo } from "./brand";

describe("storefrontLogo", () => {
  it("has a descriptive file name and alt text (SEO audit)", () => {
    const logo = storefrontLogo();
    expect(logo.src).toMatch(/online-perfume-store\.png$/);
    expect(logo.alt).toBe(`${logo.name} Online Perfume Store`);
    expect(logo.width).toBeGreaterThan(0);
    expect(logo.height).toBeGreaterThan(0);
  });
});

describe("storefrontLogo in the page's language", () => {
  it("describes the logo in each language the brand has, else in its default language", () => {
    const english = storefrontLogo(undefined, "en").alt;
    expect(storefrontLogo(undefined, "ar").alt).not.toBe(english);
    expect(storefrontLogo(undefined, "ar").alt).toMatch(/[\u0600-\u06FF]/);
    expect(storefrontLogo(undefined, "fr").alt).not.toBe(english);
    // A language the brand has no text for reads the default language's, never nothing.
    expect(storefrontLogo(undefined, "de").alt).toBe(english);
    // The brand's own name (structured data) does not change with the page.
    expect(storefrontLogo(undefined, "ar").name).toBe(storefrontLogo(undefined, "en").name);
  });
});
