"use client";

import { useCallback } from "react";
import { cardOfferFor, type CardOffer } from "../types/discovery";
import { usePromotionDiscovery } from "./usePromotionDiscovery";

/**
 * Offer facts for a list of product cards (search results, related rows, bag suggestions): one
 * discovery request with the cards' product ids, then per card the offer line and the promo price
 * (contract C5), the same values the collection grid shows.
 */
export function useCardOffers(productIds: Array<string | null | undefined>): (productId: string | null | undefined) => CardOffer {
  const ids = productIds.filter((id): id is string => Boolean(id));
  const discovery = usePromotionDiscovery(ids).data;
  return useCallback((productId) => cardOfferFor(discovery, productId), [discovery]);
}
