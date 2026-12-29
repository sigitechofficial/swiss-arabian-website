"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StorefrontMarketListResponse } from "./types/market";

const ServerMarketsContext = createContext<StorefrontMarketListResponse | null>(null);

/**
 * Hands the market list the server layout already loaded to the browser's market query, so what
 * depends on the market's settings (currency, price edits, Sapil's Shop-by row) is in the server
 * HTML instead of appearing after the browser's own request (owner 2026-12-30: "why that shop by
 * line comes late"). The browser still refreshes the list at once (useStorefrontMarkets).
 */
export function ServerMarketsProvider({ value, children }: { value: StorefrontMarketListResponse | null; children: ReactNode }) {
  return <ServerMarketsContext.Provider value={value}>{children}</ServerMarketsContext.Provider>;
}

export function useServerMarkets(): StorefrontMarketListResponse | null {
  return useContext(ServerMarketsContext);
}
