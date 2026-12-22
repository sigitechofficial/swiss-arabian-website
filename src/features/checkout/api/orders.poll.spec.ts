import { beforeEach, describe, expect, it, vi } from "vitest";

const shopperGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ shopperGet, shopperPost: vi.fn() }));
vi.mock("@/lib/storefront/context", () => ({ storefrontContextQuery: () => ({}) }));

import { notePaymentTry, pollUntilPaymentSettles } from "./orders.service";

/** What the order says, one answer per question; the last one repeats. */
function orderSays(...statuses: string[]) {
  let asked = 0;
  shopperGet.mockImplementation(async () => ({
    orderPaymentStatus: statuses[Math.min(asked++, statuses.length - 1)],
  }));
}
const fast = { attempts: 5, delayMs: 0 };

beforeEach(() => shopperGet.mockReset());

describe("pollUntilPaymentSettles", () => {
  it("a first try that is refused ends at once", async () => {
    orderSays("PENDING", "PENDING", "FAILED");
    notePaymentTry("first");
    expect(await pollUntilPaymentSettles("first", fast)).toEqual({ success: false, status: "FAILED" });
    expect(shopperGet).toHaveBeenCalledTimes(3);
  });

  it("a second try is not ended by the first try's refusal, and its success counts", async () => {
    orderSays("FAILED", "FAILED", "FAILED", "PAID");
    notePaymentTry("second");
    expect(await pollUntilPaymentSettles("second", fast)).toEqual({ success: true, status: "PAID" });
  });

  it("a second try with no other answer ends as failed, never as still waiting", async () => {
    orderSays("FAILED");
    notePaymentTry("refused-again");
    expect(await pollUntilPaymentSettles("refused-again", fast)).toEqual({ success: false, status: "FAILED" });
    expect(shopperGet).toHaveBeenCalledTimes(6);
  });

  it("stops asking once the step is closed", async () => {
    orderSays("PENDING");
    const stop = new AbortController();
    stop.abort();
    expect(await pollUntilPaymentSettles("closed", { ...fast, signal: stop.signal })).toEqual({
      success: false,
      status: "TIMEOUT",
    });
    expect(shopperGet).not.toHaveBeenCalled();
  });
});
