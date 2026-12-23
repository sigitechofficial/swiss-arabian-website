"use client";

import { useEffect } from "react";

/** The page title with its first part (the page's own name) replaced: "<name> – <site>". */
export function titleWithName(current: string, name: string): string {
  const separator = " – ";
  const at = current.indexOf(separator);
  return at >= 0 ? `${name}${current.slice(at)}` : name;
}

/**
 * An offer's product list (`/products?offer=<code>`) is prerendered as "All products": once the
 * offer is known its name is the tab's title (Azure dev 2026-12-23: every offer list read "All
 * products – Swiss Arabian UAE"). The listing's own title comes back when the offer goes.
 */
export function useOfferListTitle(name: string | null | undefined) {
  useEffect(() => {
    const wanted = name?.trim();
    if (!wanted || typeof document === "undefined") return;
    const before = document.title;
    document.title = titleWithName(before, wanted);
    return () => {
      document.title = before;
    };
  }, [name]);
}
