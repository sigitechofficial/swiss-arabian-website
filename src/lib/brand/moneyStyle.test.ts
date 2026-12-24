import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMoney } from "@/lib/format/money";

/** The text without its left-to-right isolate marks (U+2066 … U+2069). */
const plain = (...args: Parameters<typeof formatMoney>) => formatMoney(...args).replace(/[\u2066-\u2069]/g, "");

// Owner 2026-12-24: the shared widgets (chat, offers) write prices the brand's way. Sapil leaves
// ".00" off whole amounts; Swiss Arabian keeps it, exactly as before.
describe("the shared money format follows the deployment's brand", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("Swiss Arabian keeps .00 on whole amounts (unchanged)", () => {
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
    expect(plain(63, "AED")).toBe("\u20C363.00");
  });

  it("Sapil leaves .00 off whole amounts, keeps a fraction", () => {
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SAPIL");
    expect(plain(63, "AED")).toBe("\u20C363");
    expect(plain(63.5, "AED")).toBe("\u20C363.50");
  });

  it("a caller's own choice still wins on either brand", () => {
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SAPIL");
    expect(plain(63, "AED", { trimWholeAmounts: false })).toBe("\u20C363.00");
  });
});
