import { describe, expect, it } from "vitest";
import { deliveryRowValue } from "./bagData";

const money = (n: number | null | undefined, c: string | null | undefined) => `${c} ${n}`;
const t = ((key: string) => key) as unknown as Parameters<typeof deliveryRowValue>[0]["t"];
const row = (input: Partial<Parameters<typeof deliveryRowValue>[0]>) =>
  deliveryRowValue({ quoted: null, unlocked: false, standardFee: null, currency: "AED", money, t, ...input });

describe("deliveryRowValue (Azure decision-5 re-test, finding 4)", () => {
  it("shows the quote's amount, else Free once unlocked, else the market's standard fee", () => {
    expect(row({ quoted: 20 })).toBe("AED 20");
    expect(row({ unlocked: true, standardFee: "15" })).toBe("bag.deliveryFree");
    expect(row({ quoted: 0 })).toBe("bag.deliveryFree");
    expect(row({ standardFee: "15" })).toBe("AED 15");
    expect(row({ standardFee: "0" })).toBe("bag.deliveryFree");
  });

  it("says At checkout only when no fee is known", () => {
    expect(row({})).toBe("bag.deliveryAtCheckout");
    expect(row({ standardFee: "" })).toBe("bag.deliveryAtCheckout");
  });
});
