import { describe, expect, it } from "vitest";
import { canOrderWithoutSavingTicks, marketingChoice } from "./marketingChoice";

const email = { channel: "EMAIL" as const, text: "Email" };
const sms = { channel: "SMS" as const, text: "SMS" };

describe("marketing ticks", () => {
  it("sends ticks only for the boxes shown", () => {
    expect(marketingChoice([email], ["EMAIL", "SMS"])).toEqual(["EMAIL"]);
    expect(marketingChoice([email, sms], undefined)).toEqual([]);
  });

  it("lets the order go ahead unless a removed tick could still be kept", () => {
    expect(canOrderWithoutSavingTicks([email, sms], [], new Set())).toBe(true);
    expect(canOrderWithoutSavingTicks([{ ...email, kept: true }], ["EMAIL"], new Set(["EMAIL"]))).toBe(true);
    expect(canOrderWithoutSavingTicks([{ ...email, kept: true }], [], new Set())).toBe(false);
    expect(canOrderWithoutSavingTicks([email, sms], ["EMAIL"], new Set(["SMS"]))).toBe(false);
  });
});
