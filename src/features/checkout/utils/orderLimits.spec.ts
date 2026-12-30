import { describe, expect, it } from "vitest";
import { checkoutIssueMessage } from "./checkoutIssues";
import { orderLimitText } from "./orderLimits";
import { withoutBidiIsolates } from "@/lib/i18n/messages";
import { pageTranslator } from "@/lib/i18n/pageTranslator";

const text = (min: string | null, max: string | null, amount: string) =>
  withoutBidiIsolates(orderLimitText({ min, max, amount }, "QAR", pageTranslator()) ?? "").replace(/\u00a0/g, " ") || null;

describe("lowest and highest order (ST-16)", () => {
  it("says how much is missing, or what the most is; nothing when the bag fits", () => {
    expect(text("100.00", null, "60.50")).toBe("The lowest order here is QAR 100. Add QAR 39.50 more to your bag to place this order.");
    expect(text(null, "1000.00", "1000.01")).toContain("The highest order here is QAR 1,000.");
    for (const fits of [text("100", "1000", "100"), text("100", "1000", "1000"), text(null, null, "1")]) expect(fits).toBeNull();
    expect(orderLimitText(undefined, "QAR", pageTranslator())).toBeNull();
  });

  it("the server's refusals are worded by what is wrong, not by their broad type", () => {
    const say = (code: string, issueType: string) => checkoutIssueMessage([{ code, issueType, severity: "ERROR" } as never]);
    expect(say("CHECKOUT_ORDER_TOO_SMALL", "PRICE_MISSING")).toContain("below the lowest amount");
    expect(say("CHECKOUT_PLACE_NOT_SERVED", "ADDRESS_INVALID")).toContain("deliver to this place");
  });
});
