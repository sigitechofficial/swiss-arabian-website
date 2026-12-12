import { describe, expect, it, vi } from "vitest";
import {
  inlineCardFormStatus,
  payStateSnapshot,
  setCheckoutUpdating,
  setInlineCardFormStatus,
  subscribePayState,
} from "./inlineCardState";

describe("pay state shared with the Pay buttons (tester HIGH 1)", () => {
  it("tells listeners when the card form or the updating flag changes, and only then", () => {
    const listener = vi.fn();
    const stop = subscribePayState(listener);
    setInlineCardFormStatus("loading");
    setInlineCardFormStatus("loading");
    setInlineCardFormStatus("ready");
    setCheckoutUpdating(true);
    stop();
    setCheckoutUpdating(false);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(inlineCardFormStatus()).toBe("ready");
    expect(payStateSnapshot()).toEqual({ cardForm: "ready", updating: false });
    setInlineCardFormStatus(null);
  });

  it("keeps one snapshot object while nothing changes (useSyncExternalStore)", () => {
    const first = payStateSnapshot();
    setInlineCardFormStatus(null);
    expect(payStateSnapshot()).toBe(first);
  });
});
