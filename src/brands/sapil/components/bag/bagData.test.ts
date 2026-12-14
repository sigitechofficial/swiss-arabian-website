import { describe, expect, it } from "vitest";
import type { CartLine } from "@/stores/useCartStore";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { toBagLineData } from "./bagData";

// Owner 2026-12-14: "no need to show the original product price twice". The line under the name
// gives the size, plus "⃃105 each" only when there are several; one item's price is the line's own.
const t = ((key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key)) as unknown as SapilTranslator;
const money = (amount: number | null | undefined, currency: string | null | undefined) => `${currency} ${amount}`;
const line = (quantity: number) =>
  ({
    cartItemId: "c1",
    variantId: "v1",
    title: "Mystic Elixir",
    sizeLabel: "100ml",
    unitPrice: 105,
    quantity,
    currency: "AED",
  }) as unknown as CartLine;
const detail = (quantity: number) =>
  toBagLineData({ lines: [line(quantity)], promotions: null, bundlePill: () => null, money, t })[0].detail;

describe("a bag line's size line", () => {
  it("one item: the size only, no second price", () => {
    expect(detail(1)).toBe("100ml");
  });

  it("several: the size and the price of each", () => {
    expect(detail(2)).toBe('100ml · bag.each:{"price":"AED 105"}');
  });
});
