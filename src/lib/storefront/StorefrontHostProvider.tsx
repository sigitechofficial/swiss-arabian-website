"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { storefrontLogo, type StorefrontLogo } from "./brand";

/**
 * The address the page was requested on (e.g. `sp.localhost:3004`). The server
 * render has no `window`, so components read the host from here: the first
 * render and the browser then pick the same brand (no logo flip on hydration).
 */
const StorefrontHostContext = createContext<string | null>(null);

export function StorefrontHostProvider({
  host,
  children,
}: {
  host: string | null;
  children: ReactNode;
}) {
  return (
    <StorefrontHostContext.Provider value={host}>
      {children}
    </StorefrontHostContext.Provider>
  );
}

export function useStorefrontHost(): string | null {
  return useContext(StorefrontHostContext);
}

/** The brand's logo, described in the page's language. */
export function useStorefrontLogo(): StorefrontLogo {
  return storefrontLogo(useStorefrontHost(), useShopLocale());
}
