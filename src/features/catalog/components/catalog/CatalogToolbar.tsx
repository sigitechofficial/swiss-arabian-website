"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { SortOption } from "../../constants/catalogProducts";
import { catalogCount, filtersButton, toolbar } from "../../catalogChrome";
import { CatalogSortMenu, type SortMenuOption } from "./CatalogSortMenu";

type CatalogToolbarProps = {
  filtersOpen: boolean;
  onToggleFilters: () => void;
  shown: number;
  total: number;
  sort: SortOption;
  onSort: (sort: SortOption) => void;
  serverFiltered: boolean;
};

export function CatalogToolbar({
  filtersOpen,
  onToggleFilters,
  shown,
  total,
  sort,
  onSort,
  serverFiltered,
}: CatalogToolbarProps) {
  const t = useShopCopy();
  const sortOptions: SortMenuOption<SortOption>[] = [
    { value: "featured", label: t("catalog.sort.featured") },
    { value: "newest", label: t("search.sortOption.newest") },
    { value: "price-asc", label: t("catalog.sort.priceAsc") },
    { value: "price-desc", label: t("catalog.sort.priceDesc") },
    // Only listings sorted in the browser can sort by rating or sales.
    ...(serverFiltered
      ? []
      : [
          { value: "rating" as const, label: t("catalog.sort.rating") },
          { value: "bestselling" as const, label: t("catalog.sort.bestSelling") },
        ]),
  ];
  return (
    <div className={toolbar}>
      <button type="button" className={filtersButton} aria-expanded={filtersOpen} onClick={onToggleFilters}>
        {t("catalog.toolbar.filters")}
      </button>
      <p className={catalogCount} aria-live="polite">
        {t("search.showing", { shown, total })}
      </p>
      <CatalogSortMenu label={t("catalog.toolbar.sortBy")} value={sort} options={sortOptions} onChange={onSort} />
    </div>
  );
}
