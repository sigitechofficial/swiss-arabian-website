import { describe, expect, it } from "vitest";
import { deliveryFeeText, highestDeliveryFee, parseFeeRange } from "./deliveryFee";

const t = ((key: string, values?: Record<string, string>) =>
  key === "delivery.feeByWeight" ? `${values?.lowest} to ${values?.highest} by weight` : key) as never;

describe("delivery fee text", () => {
  it("one price as before, also from a backend that sends no range", () => {
    expect(deliveryFeeText({ fee: "15.00" }, "KWD", t)).toBe("KWD 15");
    expect(deliveryFeeText({ fee: "15.00", feeByWeight: null }, "KWD", t)).toBe("KWD 15");
    expect(deliveryFeeText({ fee: "0" }, "KWD", t)).toBeNull();
    expect(deliveryFeeText({ fee: null }, "KWD", t)).toBeNull();
  });

  it("priced by weight: both ends, whatever the normal fee", () => {
    const method = { fee: "20", feeByWeight: { lowest: "15", highest: "50" } };
    expect(deliveryFeeText(method, "KWD", t)).toBe("KWD 15 to KWD 50 by weight");
    expect(highestDeliveryFee(method)).toBe(50);
  });

  it("reads only a full range", () => {
    expect(parseFeeRange({ lowest: "1", highest: "2" })).toEqual({ lowest: "1", highest: "2" });
    for (const bad of [null, undefined, "x", {}, { lowest: "1" }, { lowest: "a", highest: "2" }]) expect(parseFeeRange(bad)).toBeNull();
  });
});
