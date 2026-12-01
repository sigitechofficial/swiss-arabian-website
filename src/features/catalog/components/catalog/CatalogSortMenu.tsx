"use client";

import { Select, type SelectOption } from "@/components/ui/select/Select";
import { catalogSort, catalogSortLabel } from "../../catalogChrome";

export type SortMenuOption<T extends string> = SelectOption<T>;

/**
 * The listing's and search page's sort (U113): the site's shared Select in its toolbar look, with
 * the "Sort by" label beside it (above it on narrow screens, as before).
 */
export function CatalogSortMenu<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: SortMenuOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <Select
      variant="pill"
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      className={`${catalogSort} [&>span:first-child]:shrink-0`}
      labelClassName={catalogSortLabel}
    />
  );
}
