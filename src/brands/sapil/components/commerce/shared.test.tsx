import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ path: "/cart" }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path }));

import { useSapilMoneyParts } from "./shared";
import { DIRHAM_SIGN, SAUDI_RIYAL_SIGN } from "@/lib/format/money";

describe("useSapilMoneyParts", () => {
  it("keeps v9's code in English", () => {
    state.path = "/cart";
    const { result } = renderHook(() => useSapilMoneyParts());
    expect(result.current(10, "KWD")).toEqual({ currency: "KWD", amount: "10" });
  });

  it("uses the language's own currency sign in Arabic (no English code on /ar pages)", () => {
    state.path = "/ar/cart";
    const { result } = renderHook(() => useSapilMoneyParts());
    const parts = result.current(10, "KWD");
    expect(parts.currency).toBe("د.ك.");
    expect(parts.amount).not.toMatch(/[A-Za-z]/);
  });

  /** UAE-G900: dirhams and riyals carry their central bank's sign in every language. */
  it("gives dirhams and riyals their sign in English and Arabic", () => {
    for (const path of ["/cart", "/ar/cart"]) {
      state.path = path;
      const { result } = renderHook(() => useSapilMoneyParts());
      expect(result.current(79, "AED")).toEqual({ currency: DIRHAM_SIGN, amount: "79" });
      expect(result.current(79, "SAR")).toEqual({ currency: SAUDI_RIYAL_SIGN, amount: "\u00A079" });
    }
  });
});
