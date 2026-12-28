"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { catalogKeys, fetchScentGroup } from "../api/catalog.service";
import type { ProductSummary } from "../types/product";
import { bottleLabels, shortBottleLabel } from "../utils/scentGroup";

export type CardBottleChoice = { product: ProductSummary; label: string };
/** The bottles to choose from (none: nothing to choose) and the way to choose one. */
export type CardBottlesChoice = { choices: CardBottleChoice[]; choose: (id: string) => void };

const buyable = (product: ProductSummary) =>
  product.price != null && product.isSellable !== false && product.inStock !== false;

/**
 * The bottles a linked product's card can switch between: those the shopper can buy here, the card's
 * own included. `choices` is empty when that leaves no choice, or they cannot be told apart.
 */
export function useCardBottles<T extends ProductSummary>(product: T) {
  const market = useSelectedCatalogMarket();
  const [chosenId, setChosenId] = useState(product.id);
  const { data, isPending } = useQuery({
    queryKey: [...catalogKeys.scentGroup(product.id, market?.zoneCode), market?.languageCode ?? ""],
    queryFn: () => fetchScentGroup(product.id, market?.zoneCode, market),
    enabled: Boolean(market && product.scentGroupCode),
    retry: false,
    staleTime: 60_000,
  });

  const bottles = (data ?? []).filter(buyable);
  const labels = bottles.length > 1 && bottles.some((b) => b.id === product.id) ? bottleLabels(bottles) : null;
  const choices: CardBottleChoice[] = labels
    ? bottles.map((bottle, i) => ({ product: bottle, label: shortBottleLabel(labels[i]) }))
    : [];
  const other = choices.find((choice) => choice.product.id === chosenId && chosenId !== product.id)?.product;
  // The same scent: a bottle without its own notes keeps the card's.
  const shown: T = other
    ? {
        ...product,
        ...other,
        fragranceFamilyCodes: other.fragranceFamilyCodes?.length
          ? other.fragranceFamilyCodes
          : product.fragranceFamilyCodes,
      }
    : product;

  return { shown, choices, pending: isPending, choose: setChosenId };
}
