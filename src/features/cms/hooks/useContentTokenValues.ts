"use client";

import { useMemo } from "react";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import type { ContentTokenValues } from "../utils/contentTokens";
import { contentTokenValues } from "../utils/contentTokenValues";

/** The selected market's content token values in the page's language (`contentTokens.ts`). */
export function useContentTokenValues(): ContentTokenValues {
  const locale = useShopLocale();
  const t = useShopCopy();
  const { delivery } = useMarketDelivery();
  return useMemo(() => contentTokenValues(delivery, locale, t), [delivery, locale, t]);
}
