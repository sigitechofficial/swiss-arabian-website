"use client";

import { createContext, useContext } from "react";
import type { StorefrontContextInput } from "@/lib/storefront/context";
import type { ProductDetail } from "../types/product";

/**
 * Where a product page loads its product from. The default is the public catalogue; a page that
 * shows a product the public catalogue holds back (a subscriber's early access to a launch)
 * provides its own signed-in source. `key` keeps the two apart in the query cache.
 */
export type ProductSource = {
  key: string;
  fetch: (slug: string, market: StorefrontContextInput) => Promise<ProductDetail | null>;
};

export const ProductSourceContext = createContext<ProductSource | null>(null);

export function useProductSource(): ProductSource | null {
  return useContext(ProductSourceContext);
}
