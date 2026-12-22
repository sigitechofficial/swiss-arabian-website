import { describe, expect, it } from "vitest";
import { fontFamilies, fontFamiliesWithFallback } from "./fontStack";

const font = (fontFamily: string) => ({ style: { fontFamily } });
const latin = font("'latin', 'latin Fallback'");
const latinExt = font("'latinExt', 'latinExt Fallback'");

describe("font stacks", () => {
  it("keeps the real families only: a fallback before the second file would take its letters", () => {
    expect(fontFamilies(latin, latinExt)).toBe("'latin', 'latinExt'");
  });

  it("puts the resized fallback after every real family", () => {
    expect(fontFamiliesWithFallback(latin, latinExt)).toBe("'latin', 'latinExt', 'latin Fallback'");
  });

  it("is empty where fonts are not loaded (tests)", () => {
    expect(fontFamiliesWithFallback(font(""), font(""))).toBe("");
  });
});
