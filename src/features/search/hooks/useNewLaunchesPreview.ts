"use client";

import { useMemo } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { useApiQuery } from "@/lib/api/queryHooks";
import { firstCurrencyCode } from "@/lib/format/money";
import type { ProductSummary } from "@/features/catalog/types/product";
import { merchKeys } from "@/features/merchandising/api/merch.keys";
import { fetchMerchCollectionRail } from "@/features/merchandising/api/merch.service";
import { merchCardToSummary } from "@/features/merchandising/utils/merchCardToSummary";
import { useUiStore } from "@/stores/useUiStore";
import { SEARCH_NEW_IN_LIMIT, SEARCH_NEW_IN_SLUG } from "../constants";

/** Idle search rail — merchandised new launches, not a blank catalog dump. */
export function useNewLaunchesPreview(enabled = true, limit = SEARCH_NEW_IN_LIMIT): ProductSummary[] {
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode);
  const currencyCode = useUiStore((s) => s.catalogContext?.currencyCode);

  const query = useApiQuery(
    merchKeys.collection(SEARCH_NEW_IN_SLUG, zoneCode, currencyCode),
    () => fetchMerchCollectionRail(SEARCH_NEW_IN_SLUG),
    {
      enabled,
      staleTime: 60_000,
      placeholderData: keepPreviousData,
    },
  );

  return useMemo(() => {
    const fallbackCurrency =
      firstCurrencyCode(query.data?.context.currencyCode, currencyCode);
    return (query.data?.products ?? [])
      .map((card) => merchCardToSummary(card, fallbackCurrency))
      .filter((item): item is ProductSummary => Boolean(item?.slug))
      .slice(0, limit);
  }, [currencyCode, limit, query.data]);
}
