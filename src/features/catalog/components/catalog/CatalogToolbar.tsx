"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { SortOption } from "../../constants/catalogProducts";
import { catalogCount, catalogCountLong, catalogCountShort, filtersButton, toolbar } from "../../catalogChrome";
import { CatalogCount } from "./CatalogCount";
import { CatalogSortMenu, type SortMenuOption } from "./CatalogSortMenu";
import { useStickyUnderHeader } from "./useStickyUnderHeader";

type CatalogToolbarProps = {
  filtersOpen: boolean;
  onToggleFilters: () => void;
  shown: number;
  total: number;
  sort: SortOption;
  onSort: (sort: SortOption) => void;
};

export function CatalogToolbar({
  filtersOpen,
  onToggleFilters,
  shown,
  total,
  sort,
  onSort,
}: CatalogToolbarProps) {
  const t = useShopCopy();
  const sortOptions: SortMenuOption<SortOption>[] = [
    { value: "featured", label: t("catalog.sort.featured") },
    { value: "newest", label: t("search.sortOption.newest") },
    { value: "price-asc", label: t("catalog.sort.priceAsc") },
    { value: "price-desc", label: t("catalog.sort.priceDesc") },
    // No "rating" or "best selling" here: a listing sorted in the browser has neither figure, and a
    // sort over values that are all 0 only pretends to sort (UAE-G363).
  ];
  const stickyRef = useStickyUnderHeader<HTMLDivElement>();
  return (
    <div className={toolbar} ref={stickyRef}>
      <button
        type="button"
        className={filtersButton}
        aria-expanded={filtersOpen}
        aria-haspopup="dialog"
        onClick={onToggleFilters}
      >
        {t("catalog.toolbar.filters")}
      </button>
      {/* Phones show the short count, which fits between Filters and Sort (UAE-G896: "Showing 2…"). */}
      <p className={catalogCount} aria-live="polite">
        <span className={catalogCountLong}>
          <CatalogCount shown={shown} total={total} />
        </span>
        <span className={catalogCountShort}>{t("catalog.countShort", { count: total })}</span>
      </p>
      <CatalogSortMenu label={t("catalog.toolbar.sortBy")} value={sort} options={sortOptions} onChange={onSort} />
    </div>
  );
}
