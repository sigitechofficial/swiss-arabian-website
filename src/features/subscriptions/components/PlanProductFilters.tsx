"use client";

import { CatalogSortMenu, type SortMenuOption } from "@/features/catalog/components/catalog/CatalogSortMenu";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useFamilyName } from "@/lib/site/useFamilyName";
import type { PlanProduct } from "../types/subscription.types";
import {
  EMPTY_PLAN_PRODUCT_FILTER,
  isFiltering,
  planFamilyOptions,
  type PlanProductFilter,
  type PlanProductSort,
} from "../utils/planProductFilters";

/**
 * P1 (2026-12-01): the fragrance picker's search, family and sort (plan page "Pick my own", account
 * "Change your picks" and "Change how fragrances are chosen"), built from the collection page's own
 * pieces (owner: use the shop's filters): its sort menu (Featured, Newest, Name A–Z / Z–A), the
 * "Fragrance family" choices with counts in the same menu (one line however many there are), the
 * "Showing x of y" count and "Clear all".
 * `showSearch`: false where the page has its own search box.
 */
export function PlanProductFilters({
  rows,
  shown,
  value,
  onChange,
  showSearch = true,
}: {
  rows: readonly PlanProduct[];
  /** How many fragrances the filters leave. */
  shown: number;
  value: PlanProductFilter;
  onChange: (next: PlanProductFilter) => void;
  showSearch?: boolean;
}) {
  const t = useShopCopy();
  const families = planFamilyOptions(rows, useFamilyName(), useShopLocale());
  const familyOptions: SortMenuOption<string>[] = [
    { value: "all", label: t("catalog.filters.allFamilies") },
    ...families.map((family) => ({ value: family.code, label: `${family.label} (${family.count})` })),
  ];
  const sortOptions: SortMenuOption<PlanProductSort>[] = [
    { value: "featured", label: t("catalog.sort.featured") },
    { value: "newest", label: t("search.sortOption.newest") },
    { value: "az", label: t("search.sortOption.nameAsc") },
    { value: "za", label: t("search.sortOption.nameDesc") },
  ];
  return (
    <div className="flex flex-col gap-3" data-plan-product-filters="">
      {showSearch ? (
        <label className="flex min-h-[46px] min-w-0 items-center rounded-lg px-3.5 shadow-[inset_0_0_0_0.5px_#8a8a8a]">
          <span className="sr-only">{t("subs.club.search")}</span>
          <input
            type="search"
            value={value.search}
            onChange={(event) => onChange({ ...value, search: event.target.value })}
            placeholder={t("subs.club.searchPlaceholder")}
            className="min-w-0 flex-1 border-0 bg-transparent text-body-sm text-[var(--ink,#241f1b)] outline-none max-[767px]:text-body-lg"
          />
        </label>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 text-label text-[var(--ink-2,#5b5148)]">
        <span role="status">{t("search.showing", { shown, total: rows.length })}</span>
        {isFiltering(value) ? (
          <button
            type="button"
            className="cursor-pointer font-semibold text-[var(--copper,#8c4435)] underline underline-offset-2"
            onClick={() => onChange({ ...EMPTY_PLAN_PRODUCT_FILTER, sort: value.sort })}
          >
            {t("catalog.filters.clearAll")}
          </button>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 max-[860px]:w-full max-[860px]:flex-nowrap max-[860px]:justify-between max-[860px]:gap-x-2">
          {families.length > 0 ? (
            <CatalogSortMenu
              label={t("product.fragranceFamily")}
              value={value.family || "all"}
              options={familyOptions}
              onChange={(family) => onChange({ ...value, family: family === "all" ? "" : family })}
            />
          ) : null}
          <CatalogSortMenu label={t("catalog.toolbar.sortBy")} value={value.sort} options={sortOptions} onChange={(sort) => onChange({ ...value, sort })} />
        </div>
      </div>
    </div>
  );
}
