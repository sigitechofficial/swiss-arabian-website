import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

// The selected market's saved time zone (MarketProvider reads it from /storefront/markets).
let selected: { timeZone: string | null } | null = null;
vi.mock("@/providers/MarketProvider", () => ({ useOptionalMarket: () => selected }));

import { MarketTimeZoneProvider, useMarketTimeZone } from "./MarketTimeZoneProvider";

describe("useMarketTimeZone", () => {
  it("uses the page's market zone from the server, even if another market is selected", () => {
    selected = { timeZone: "Asia/Riyadh" };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <MarketTimeZoneProvider timeZone="Asia/Qatar">{children}</MarketTimeZoneProvider>
    );
    expect(renderHook(() => useMarketTimeZone(), { wrapper }).result.current).toBe("Asia/Qatar");
  });

  it("outside the provider, uses the selected market's saved clock, else UTC (never another market's)", () => {
    selected = { timeZone: "Asia/Kuwait" };
    expect(renderHook(() => useMarketTimeZone()).result.current).toBe("Asia/Kuwait");
    selected = { timeZone: null };
    expect(renderHook(() => useMarketTimeZone()).result.current).toBe("UTC");
    selected = null;
    expect(renderHook(() => useMarketTimeZone()).result.current).toBe("UTC");
  });
});
