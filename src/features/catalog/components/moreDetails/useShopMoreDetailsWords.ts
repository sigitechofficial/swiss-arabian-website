"use client";

import { useMemo } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { isWeightUnit, type MoreDetailsWords, type WeightUnit } from "../../utils/moreDetailsFormat";

const UNIT_KEYS = {
  g: "moreDetails.unit.g",
  kg: "moreDetails.unit.kg",
  oz: "moreDetails.unit.oz",
  lb: "moreDetails.unit.lb",
} as const satisfies Record<WeightUnit, MessageKey>;

/** "More details" words from the site's messages (`src/messages/<language>.json`, `moreDetails.*`). */
export function useShopMoreDetailsWords(): MoreDetailsWords {
  const t = useShopCopy();
  return useMemo(
    () => ({
      yes: t("moreDetails.yes"),
      no: t("moreDetails.no"),
      newTab: t("share.newTab"),
      withUnit: (unit, value) => (isWeightUnit(unit) ? t(UNIT_KEYS[unit], { value }) : null),
    }),
    [t],
  );
}
