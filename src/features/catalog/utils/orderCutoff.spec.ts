import { describe, expect, it } from "vitest";
import { minutesToCutoff, parseOrderCutoff } from "./orderCutoff";
import { parseShippingPromise } from "./pdpShipping";

// 2026-12-07 is a Monday. Dubai is UTC+4.
const at = (iso: string) => new Date(iso);
const dubai = { time: "14:00", weekdays: [1, 2, 3, 4, 5, 6], timeZone: "Asia/Dubai" };

describe("order cut-off (UAE-G105)", () => {
  it("counts the minutes left on the market clock, before the cut-off on a cut-off day", () => {
    // 11:45 in Dubai.
    expect(minutesToCutoff(dubai, at("2026-12-07T07:45:00Z"))).toBe(135);
    // 13:59 in Dubai: one minute left.
    expect(minutesToCutoff(dubai, at("2026-12-07T09:59:00Z"))).toBe(1);
  });

  it("says nothing after the cut-off, on a day it does not hold, or with an unknown clock", () => {
    expect(minutesToCutoff(dubai, at("2026-12-07T10:00:00Z"))).toBeNull();
    // Sunday in Dubai.
    expect(minutesToCutoff(dubai, at("2026-12-06T06:00:00Z"))).toBeNull();
    expect(minutesToCutoff({ ...dubai, timeZone: "Not/AZone" }, at("2026-12-07T06:00:00Z"))).toBeNull();
    // No day listed: every day.
    expect(minutesToCutoff({ ...dubai, weekdays: [] }, at("2026-12-06T09:00:00Z"))).toBe(60);
  });

  it("reads the API's cut-off with the delivery promise, and drops an unreadable one", () => {
    const promise = parseShippingPromise({
      zoneDeliveryMethodId: "zdm-1",
      partnerCode: "iq",
      methodCode: "standard",
      displayName: "Standard",
      currencyCode: "AED",
      orderCutoff: { time: "14:00", weekdays: [1, 9], timeZone: "Asia/Dubai" },
    });
    expect(promise?.orderCutoff).toEqual({ time: "14:00", weekdays: [1], timeZone: "Asia/Dubai" });
    expect(parseOrderCutoff({ time: "2pm", timeZone: "Asia/Dubai" })).toBeNull();
    expect(parseOrderCutoff({ time: "14:00" })).toBeNull();
    expect(parseOrderCutoff(null)).toBeNull();
  });
});
