import type { StateStorage } from "zustand/middleware";
import { storefrontStorageKey } from "./brand";

/** Persist keys include the shop host so brands do not share cart / market. */
export function brandScopedStorage(): StateStorage {
  return {
    getItem: (name) => {
      if (typeof window === "undefined") return null;
      return window.localStorage.getItem(storefrontStorageKey(name));
    },
    setItem: (name, value) => {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(storefrontStorageKey(name), value);
    },
    removeItem: (name) => {
      if (typeof window === "undefined") return;
      window.localStorage.removeItem(storefrontStorageKey(name));
    },
  };
}

/**
 * Like brandScopedStorage, but one entry per market too (`sa-cart-v2:KSA`): on the brand's shared
 * address every market (`/~URD1`, `/~KSA`, ...) has the same origin, so a single key let the UAE
 * bag show and check out on the KSA site after "Switch to KSA" (Azure dev QA-17). Each market's
 * bag is kept for when the shopper comes back. `market()` is read on every access.
 */
export function marketScopedStorage(market: () => string | null): StateStorage {
  const base = brandScopedStorage();
  const key = (name: string) => {
    const code = market()?.trim().toUpperCase();
    return code ? `${name}:${code}` : name;
  };
  return {
    getItem: (name) => base.getItem(key(name)),
    setItem: (name, value) => base.setItem(key(name), value),
    removeItem: (name) => base.removeItem(key(name)),
  };
}
