import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/promotions/hooks/useGiftAwards", () => ({ useSavingsTotal: () => 47.25 }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => (key === "promotions.totalSavings" ? "Total savings" : key) }));

import { useSapilSavings } from "./SapilOfferTags";

describe("Total savings (QA-133)", () => {
  it("is an amount saved, shown without a minus, in Sapil's money format", () => {
    const money = (n: number | null | undefined, c: string | null | undefined) => `${c} ${n}`;
    const { result } = renderHook(() => useSapilSavings(null, "AED", money));
    expect(result.current).toEqual({ label: "Total savings", value: "AED 47.25", amount: 47.25 });
  });
});
