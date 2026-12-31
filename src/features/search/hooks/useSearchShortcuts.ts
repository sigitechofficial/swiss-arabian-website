"use client";

import { useMemo } from "react";
import type { MessageKey } from "@/lib/i18n/messages";
import { useBundleLinks } from "@/features/home/hooks/useBundleLinks";
import { SEARCH_GIFT_SETS_LABEL, SEARCH_IDLE_SHORTCUTS } from "../constants";

/**
 * The shortcuts under an empty or fruitless search. Gift sets have another address in every market
 * (UAE `giftsets-gifts`, Qatar `gifting-collection`): the link comes from the market's own menu, and
 * a market with no gift sets there gets no such shortcut (BUG-049: a fixed address opened a 404).
 */
export function useSearchShortcuts(): readonly { label: MessageKey; href: string }[] {
  const { giftHref, giftSlug } = useBundleLinks(undefined);
  const gifts = giftSlug ? giftHref : null;
  return useMemo(
    () => [...SEARCH_IDLE_SHORTCUTS, ...(gifts ? [{ label: SEARCH_GIFT_SETS_LABEL, href: gifts }] : [])],
    [gifts],
  );
}
