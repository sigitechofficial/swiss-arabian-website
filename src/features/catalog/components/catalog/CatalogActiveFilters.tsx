"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";

export type ActiveFilterChip = {
  /** Stable key (the filter group). */
  key: string;
  /** What is filtered, as the shopper reads it ("Rose", "AED 40 – 100"). */
  label: string;
};

/**
 * U111: what the listing is filtered by, above the grid ("Rose ×"), so the count line ("Showing 1
 * of 1") is never read without its reason. One chip per filter, each removable; "Clear all" once
 * there is more than one. Nothing is drawn without an active filter.
 */
export function CatalogActiveFilters({
  chips,
  onRemove,
  onClearAll,
}: {
  chips: ActiveFilterChip[];
  onRemove: (key: string) => void;
  onClearAll: () => void;
}) {
  const t = useShopCopy();
  if (chips.length === 0) return null;
  return (
    <div
      className="-mt-1 mb-4 flex flex-wrap items-center gap-2"
      role="group"
      aria-label={t("catalog.filters.active")}
    >
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--line,#e5dccd)] bg-white px-3.5 text-[0.85rem] text-[var(--ink,#2c241d)] transition-colors hover:border-[#8E4636] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E4636]"
          aria-label={t("catalog.filters.remove", { filter: chip.label })}
          onClick={() => onRemove(chip.key)}
        >
          <bdi>{chip.label}</bdi>
          <svg viewBox="0 0 12 12" className="size-3 text-[var(--ink-2,#6b5f53)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 3l6 6M9 3L3 9" />
          </svg>
        </button>
      ))}
      {chips.length > 1 ? (
        <button
          type="button"
          className="min-h-9 cursor-pointer border-0 bg-transparent px-1 text-[0.85rem] font-semibold text-[#8E4636] underline underline-offset-2"
          onClick={onClearAll}
        >
          {t("catalog.filters.clearAll")}
        </button>
      ) : null}
    </div>
  );
}
