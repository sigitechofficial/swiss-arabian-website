"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { NavigationPayload } from "./types/navigation";

/** The menus the server loaded for this page's market and language. */
export type ServerNavigation = { zoneCode: string; language: string; payload: NavigationPayload };

const ServerNavigationContext = createContext<ServerNavigation | null>(null);

/**
 * Hands the menus the server layout loaded to the header and footer, so their links are in the
 * server HTML (crawlers, no layout shift, a menu even when the browser's request is slow; UAE-G375).
 * The browser keeps them fresh with its own query (useNavigation).
 */
export function NavigationProvider({ value, children }: { value: ServerNavigation | null; children: ReactNode }) {
  return <ServerNavigationContext.Provider value={value}>{children}</ServerNavigationContext.Provider>;
}

export function useServerNavigation(): ServerNavigation | null {
  return useContext(ServerNavigationContext);
}
