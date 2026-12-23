import { afterEach, describe, expect, it, vi } from "vitest";
import { isFailedPaymentReturnMessage, paymentReturnFailed, paymentReturnScript } from "./paymentReturn";

/** Runs the head script as a page at `search`, inside another window or not; returns what it posted. */
function runAt(search: string, framed = true): unknown[] {
  const posted: unknown[] = [];
  const page: { parent?: unknown } = {};
  page.parent = framed ? { postMessage: (data: unknown) => posted.push(data) } : page;
  new Function("window", "location", paymentReturnScript())(page, { search });
  return posted;
}

afterEach(() => vi.restoreAllMocks());

describe("payment return", () => {
  it.each([
    ["?success=false", true],
    ["?success=0&id=7", true],
    ["?success=False&pending=false", true],
    ["?success=false&pending=true", false],
    ["?success=true", false],
    ["", false],
  ])("%s: failed is %s, on the page and in the window", (search, failed) => {
    expect(paymentReturnFailed(search)).toBe(failed);
    expect(runAt(search).some(isFailedPaymentReturnMessage)).toBe(failed);
  });

  it("says nothing when the page is not inside a window", () => {
    expect(runAt("?success=false", false)).toEqual([]);
  });

  it("ignores other messages", () => {
    expect(isFailedPaymentReturnMessage(null)).toBe(false);
    expect(isFailedPaymentReturnMessage({ type: "paymentResponse" })).toBe(false);
  });
});
