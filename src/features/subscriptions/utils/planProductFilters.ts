import type { PlanProduct } from "../types/subscription.types";

/** P1 (2026-12-01): how the fragrance picker narrows and orders the plan's list. */
/** "featured": the plan's own order (as the admin arranged it). */
export type PlanProductSort = "featured" | "az" | "za" | "newest";

export type PlanProductFilter = {
  search: string;
  /** A family code ("" = every family). */
  family: string;
  sort: PlanProductSort;
};

export const EMPTY_PLAN_PRODUCT_FILTER: PlanProductFilter = { search: "", family: "", sort: "featured" };

/** True when the shopper narrowed the list (sorting alone narrows nothing). */
export function isFiltering(filter: PlanProductFilter): boolean {
  return filter.search.trim() !== "" || filter.family !== "";
}

/** The families the plan's fragrances belong to, once each, by name, with how many (the shop's facet shape). */
export function planFamilyOptions(
  rows: readonly PlanProduct[],
  /** A family's name in the page's language (`useFamilyName`). */
  nameOf: (code: string) => string,
  locale?: string,
): Array<{ code: string; label: string; count: number }> {
  const byCode = new Map<string, { label: string; count: number }>();
  for (const row of rows) {
    for (const family of row.families ?? []) {
      if (!family.code) continue;
      const seen = byCode.get(family.code);
      if (seen) seen.count += 1;
      else byCode.set(family.code, { label: nameOf(family.code), count: 1 });
    }
  }
  return [...byCode.entries()]
    .map(([code, { label, count }]) => ({ code, label, count }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
}

/**
 * The plan's fragrances the shopper is looking for: the same list as always (the plan's products for
 * the market and audience, sellable now), only narrowed by name / SKU and family, then ordered.
 * Picks are kept by the caller whatever is shown.
 */
export function filterPlanProducts(
  rows: readonly PlanProduct[],
  filter: PlanProductFilter,
  locale?: string,
): PlanProduct[] {
  const needle = filter.search.trim().toLocaleLowerCase(locale);
  const narrowed = rows.filter((row) => {
    if (needle && !`${row.name} ${row.sku}`.toLocaleLowerCase(locale).includes(needle)) return false;
    if (filter.family && !(row.families ?? []).some((family) => family.code === filter.family)) return false;
    return true;
  });
  const byName = (a: PlanProduct, b: PlanProduct) => a.name.localeCompare(b.name, locale);
  if (filter.sort === "za") return narrowed.sort((a, b) => byName(b, a));
  if (filter.sort === "newest") {
    return narrowed.sort((a, b) => (b.addedAt ?? "").localeCompare(a.addedAt ?? "") || byName(a, b));
  }
  if (filter.sort === "az") return narrowed.sort(byName);
  return narrowed;
}
