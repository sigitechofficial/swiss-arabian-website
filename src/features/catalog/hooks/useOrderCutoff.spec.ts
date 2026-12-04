import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cutoffParts, useMinutesToCutoff } from "./useOrderCutoff";

const cutoff = { time: "14:00", weekdays: [], timeZone: "Asia/Dubai" };

describe("useMinutesToCutoff (UAE-G105)", () => {
  afterEach(() => vi.useRealTimers());

  it("counts down live and goes when the cut-off passes", () => {
    vi.useFakeTimers();
    // 13:59 in Dubai.
    vi.setSystemTime(new Date("2026-12-07T09:59:00Z"));
    const { result } = renderHook(() => useMinutesToCutoff(cutoff));
    expect(result.current).toBe(1);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toBeNull();
  });

  it("says nothing without a cut-off", () => {
    const { result } = renderHook(() => useMinutesToCutoff(null));
    expect(result.current).toBeNull();
  });

  it("splits the time left into hours and minutes", () => {
    expect(cutoffParts(135)).toEqual({ hours: 2, minutes: 15 });
    expect(cutoffParts(45)).toEqual({ hours: 0, minutes: 45 });
  });
});
