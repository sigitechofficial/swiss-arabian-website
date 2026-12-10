import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useMarketSwitchConfirmation } from "./useMarketSwitchConfirmation";

function setup(items: number, marketId = "URD1") {
  const switchMarket = vi.fn();
  const hook = renderHook(() =>
    useMarketSwitchConfirmation({ marketId, switchMarket, bagItemCount: () => items }),
  );
  return { hook, switchMarket };
}

/** UAE-G862: switching market swapped the bag without a word. */
describe("useMarketSwitchConfirmation", () => {
  it("switches at once when the bag is empty", () => {
    const { hook, switchMarket } = setup(0);
    act(() => hook.result.current.request("KWT"));
    expect(switchMarket).toHaveBeenCalledWith("KWT");
    expect(hook.result.current.pending).toBeNull();
  });

  it("asks first when the bag holds items, and switches only on yes", () => {
    const { hook, switchMarket } = setup(2);
    act(() => hook.result.current.request("KWT"));
    expect(switchMarket).not.toHaveBeenCalled();
    expect(hook.result.current.pending).toBe("KWT");
    act(() => hook.result.current.confirm());
    expect(switchMarket).toHaveBeenCalledWith("KWT");
    expect(hook.result.current.pending).toBeNull();
  });

  it("stays when the shopper says no", () => {
    const { hook, switchMarket } = setup(2);
    act(() => hook.result.current.request("KWT"));
    act(() => hook.result.current.cancel());
    expect(switchMarket).not.toHaveBeenCalled();
    expect(hook.result.current.pending).toBeNull();
  });

  it("does nothing for the market already in use or no market", () => {
    const { hook, switchMarket } = setup(2);
    act(() => hook.result.current.request("URD1"));
    act(() => hook.result.current.request(null));
    expect(switchMarket).not.toHaveBeenCalled();
    expect(hook.result.current.pending).toBeNull();
  });
});
