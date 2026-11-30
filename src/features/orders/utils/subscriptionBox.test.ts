import { describe, expect, it } from "vitest";
import { englishTranslator } from "@/lib/i18n/messages";
import { subscriptionBoxLine, subscriptionHref } from "./subscriptionBox";

const link = {
  subscriptionId: "sub-1",
  planName: "Scent Club Plus",
  cycleNumber: 2,
  // 29 Dec 20:38 UTC is 30 Dec in Dubai: the market's month, not UTC's.
  periodStart: "2026-12-31T21:00:00.000Z",
  timeZone: "Asia/Dubai",
};

describe("subscription box line (D51)", () => {
  it("names the plan and the box's month in the market's time zone", () => {
    expect(subscriptionBoxLine(link, englishTranslator, "en")).toBe("Scent Club Plus · January box");
  });
  it("falls back to the box number when the month isn't known, and links the subscription", () => {
    expect(subscriptionBoxLine({ ...link, periodStart: null }, englishTranslator, "en")).toBe("Scent Club Plus · box 2");
    expect(subscriptionHref(link)).toBe("/account/subscription/sub-1");
  });
});
