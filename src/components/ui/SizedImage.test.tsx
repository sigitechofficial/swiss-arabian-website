import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SizedImage } from "./SizedImage";

const photo = "https://stswissarabiandev.blob.core.windows.net/catalog-images/products/p/1.webp";

describe("SizedImage (UAE-G1173)", () => {
  it("loads a catalogue photo from the optimiser at its shown width, 1x and 2x", () => {
    const img = render(<SizedImage src={photo} width={92} alt="" />).container.querySelector("img")!;
    expect(img.getAttribute("src")).toContain("/_next/image?url=");
    expect(img.getAttribute("src")).toMatch(/w=(96|128|256)\b/);
    expect(img.getAttribute("srcset")).toMatch(/ 1x, .* 2x$/);
    expect(img.getAttribute("srcset")).not.toMatch(/w=(1080|1200|1920|2048|3840)\b/);
    expect(img).toHaveAttribute("loading", "lazy");
    // The layout keeps sizing it through its parent: no width or height attributes of its own.
    expect(img).not.toHaveAttribute("width");
  });

  it("gives a screen-wide tile its width set", () => {
    const img = render(<SizedImage src={photo} width={480} sizes="50vw" alt="" />).container.querySelector("img")!;
    expect(img).toHaveAttribute("sizes", "50vw");
    expect(img.getAttribute("srcset")).toMatch(/\d+w/);
  });

  it("shows an SVG or an unknown host as sent", () => {
    const svg = render(<SizedImage src="/assets/x.svg" width={40} alt="" />).container.querySelector("img")!;
    expect(svg).toHaveAttribute("src", "/assets/x.svg");
    const other = render(<SizedImage src="https://elsewhere.example/a.jpg" width={40} alt="" />).container.querySelector("img")!;
    expect(other).toHaveAttribute("src", "https://elsewhere.example/a.jpg");
  });

  it("writes the box size only where the markup reserves it", () => {
    const img = render(<SizedImage src={photo} width={152} height={190} alt="" />).container.querySelector("img")!;
    expect(img).toHaveAttribute("width", "152");
    expect(img).toHaveAttribute("height", "190");
  });
});
