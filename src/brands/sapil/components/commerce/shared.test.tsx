import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ path: "/cart" }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path }));

import { useSapilMoneyParts } from "./shared";
import { DIRHAM_SIGN, SAUDI_RIYAL_SIGN } from "@/lib/format/money";

describe("useSapilMoneyParts", () => {
  it("writes a currency without a sign by its code, without .00 on whole amounts", () => {
    state.path = "/cart";
    const { result } = renderHook(() => useSapilMoneyParts());
    expect(result.current(10, "KWD")).toEqual({ currency: "KWD", amount: "10" });
  });

  it("writes prices the same way in every language (owner decision, Sapil plan 2026-12-11)", () => {
    state.path = "/cart";
    const english = renderHook(() => useSapilMoneyParts()).result.current(10.5, "KWD");
    state.path = "/ar/cart";
    const arabic = renderHook(() => useSapilMoneyParts()).result.current(10.5, "KWD");
    expect(arabic).toEqual(english);
    expect(arabic).toEqual({ currency: "KWD", amount: "10.500" });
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
