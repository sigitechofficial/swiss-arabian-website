"use client";

import { useEffect, useRef, useState } from "react";
import { ApiClientError } from "@/lib/api/apiError";
import { knownErrorMessage } from "@/lib/api/userFacingErrors";
import type { PromotionGiftAward } from "../types/promotions";
import { giftDisplayName } from "../utils/giftWithPurchase";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useGiftCatalogMap } from "./useGiftCatalog";
import { useGiftChoice } from "./useGiftChoice";
import { useCartStore } from "@/stores/useCartStore";

export type GiftChoiceError = { code: string | null; message: string | null };

/** How long the "gift added" moment shows before the dialog closes by itself. */
export const GIFT_ADDED_MOMENT_MS = 1800;

/**
 * The free-gift choice dialog, for every brand's view: the award's gifts with
 * their catalog title and image, and choosing one (the dialog closes when the
 * cart accepts it; an error is kept for the view to word).
 *
 * `celebrate`: once the cart accepts the gift, `added` names it for a short moment (the view
 * celebrates it) and the dialog then closes by itself; with reduced motion it closes at once.
 */
export function useGiftChoiceDialog(
  award: PromotionGiftAward,
  onClose: () => void,
  { celebrate = false }: { celebrate?: boolean } = {},
) {
  const t = useShopCopy();
  const choice = useGiftChoice();
  const currency = useCartStore((s) => s.totals?.currency ?? null);
  const catalog = useGiftCatalogMap(award.choices, currency);
  const [error, setError] = useState<GiftChoiceError | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const gifts = award.choices.map((gift) => {
    const product = catalog.get(gift.sku);
    return {
      sku: gift.sku,
      title: product?.title || giftDisplayName(gift, t),
      /** The gift the bag has now (the dialog opened again to change it). */
      chosen: award.giftItems.some((given) => given.sku === gift.sku),
      image: product?.imageUrl || gift.imageUrl || null,
      /** What the gift is worth in the shop; null when not known. The shopper pays nothing. */
      worth: product?.price != null && product.price > 0 ? product.price : null,
      currency: product?.currency ?? null,
      /** A readable SKU is shown under the name; generated ids are not. */
      showSku: !gift.sku.includes(":") && gift.sku.length <= 48,
    };
  });

  async function select(sku: string) {
    setError(null);
    try {
      await choice.select.mutateAsync({
        sku,
        promotionCode: award.choiceCode ?? award.promotionCode,
      });
      const reduce =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!celebrate || reduce) {
        onClose();
        return;
      }
      setAdded(sku);
      closeTimer.current = setTimeout(onClose, GIFT_ADDED_MOMENT_MS);
    } catch (caught) {
      setError({
        code: caught instanceof ApiClientError ? (caught.code ?? null) : null,
        message: knownErrorMessage(caught),
      });
    }
  }

  return {
    gifts,
    select,
    pending: choice.select.isPending || added != null,
    error,
    added,
  };
}
