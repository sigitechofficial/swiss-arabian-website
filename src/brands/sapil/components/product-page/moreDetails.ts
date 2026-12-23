"use client";

import { useMemo } from "react";
import type { MoreDetailsClasses } from "@/features/catalog/components/moreDetails/ProductMoreDetails";
import { isWeightUnit, type MoreDetailsWords, type WeightUnit } from "@/features/catalog/utils/moreDetailsFormat";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";

const UNIT_KEYS = {
  g: "product.unitG",
  kg: "product.unitKg",
  oz: "product.unitOz",
  lb: "product.unitLb",
} as const satisfies Record<WeightUnit, SapilCopyKey>;

/** "More details" words from Sapil's own messages (`messages/<language>/product.json`). */
export function useSapilMoreDetailsWords(): MoreDetailsWords {
  const t = useSapilCopy();
  return useMemo(
    () => ({
      yes: t("product.moreDetailsYes"),
      no: t("product.moreDetailsNo"),
      newTab: t("product.moreDetailsNewTab"),
      withUnit: (unit, value) => (isWeightUnit(unit) ? t(UNIT_KEYS[unit], { value }) : null),
    }),
    [t],
  );
}

/**
 * "More details" as rows of the buy box's details card (size, collection, family): the same row,
 * name on the start side and value on the end; a long value wraps inside its column.
 */
export const SAPIL_MORE_DETAILS_CLASSES: MoreDetailsClasses = {
  list: "my-[20px] bg-sapil-white rounded-[24px] px-[20px] py-[4px] shadow-[0_1px_2px_rgba(60,45,30,.05)]",
  row: "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-[16px] py-[16px] border-b border-sapil-line last:border-b-0 max-900:grid-cols-2",
  term: "text-sapil-ink-2 text-[16px]",
  value: "font-[600] text-[16px] min-w-0 whitespace-pre-line [overflow-wrap:anywhere]",
  link: "underline underline-offset-[3px] hover:text-sapil-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapil-accent",
  images: "m-0 p-0 list-none flex flex-wrap gap-[10px]",
  image: "block h-auto max-w-[140px] rounded-[16px] bg-sapil-white object-contain shadow-[0_1px_2px_rgba(60,45,30,.05)]",
  items: "m-0 p-0 list-none flex flex-wrap gap-x-[14px] gap-y-[4px]",
};
