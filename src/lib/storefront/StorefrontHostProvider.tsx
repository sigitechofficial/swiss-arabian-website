"use client";

import { createContext, useContext, type ReactNode } from "react";
import { brandDisplayName, getBrand, type ActiveBrand } from "@/lib/brand";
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

/**
 * The brand of the page's address. In a component use this, not `getBrand()`: without a host the
 * server names the build's brand (Swiss Arabian on sp.localhost) and the browser the address's own,
 * so React reports a text mismatch (its error 418) and redraws the page.
 */
export function useBrand(): ActiveBrand {
  return getBrand(useStorefrontHost());
}

/** That brand's name in the page's language ("Sapil" / "سابيل"). */
export function useBrandName(): string {
  return brandDisplayName(useShopLocale(), useStorefrontHost());
}

/** The brand's logo, described in the page's language. */
export function useStorefrontLogo(): StorefrontLogo {
  return storefrontLogo(useStorefrontHost(), useShopLocale());
}
