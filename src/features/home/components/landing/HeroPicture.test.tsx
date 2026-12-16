import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroPicture } from "./HeroPicture";

const desktop = "/hero-desktop.webp";
const mobile = "/hero-mobile.webp";

describe("HeroPicture", () => {
  it("gives the phone image its own crop (Media Library focal point)", () => {
    const { container } = render(
      <HeroPicture desktop={desktop} mobile={mobile} alt="" objectPosition="30% 40%" mobileObjectPosition="80% 20%" />,
    );
    const img = container.querySelector("img")!;
    expect(img.style.objectPosition).toBe("30% 40%");
    expect(img.style.getPropertyValue("--hero-op-m")).toBe("80% 20%");
    expect(img.className).toContain("max-[700px]:[object-position:var(--hero-op-m)]!");
  });

  it("keeps one crop when the phone image has no focal point", () => {
    const { container } = render(<HeroPicture desktop={desktop} mobile={mobile} alt="" objectPosition="30% 40%" />);
    const img = container.querySelector("img")!;
    expect(img.style.getPropertyValue("--hero-op-m")).toBe("");
    expect(img.className).not.toContain("--hero-op-m");
  });
});
