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
import { getBrand } from "@/lib/brand";
import { SEARCH_NEW_IN_LIMIT } from "../constants";

/** Idle search rail — the brand's merchandised "New in" collection, not a blank catalog dump. */
export function useNewLaunchesPreview(enabled = true, limit = SEARCH_NEW_IN_LIMIT): ProductSummary[] {
  const slug = getBrand().catalog.newInCollection;
  const zoneCode = useUiStore((s) => s.catalogContext?.zoneCode);
  const currencyCode = useUiStore((s) => s.catalogContext?.currencyCode);

  const query = useApiQuery(
    merchKeys.collection(slug, zoneCode, currencyCode),
    () => fetchMerchCollectionRail(slug),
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
