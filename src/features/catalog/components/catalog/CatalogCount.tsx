"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";

/**
 * How many products a listing or a search has, said once: "5 products", or "Showing 24 of 60" while
 * more are still to load (owner, 2026-12-27: "5 products" and "Showing 5 of 5" said it twice).
 */
export function CatalogCount({ shown, total }: { shown: number; total: number }) {
  const t = useShopCopy();
  return shown < total ? t("search.showing", { shown, total }) : t("catalog.productCount", { count: total });
}
