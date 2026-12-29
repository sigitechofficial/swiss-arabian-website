"use client";

import { firstCurrencyCode } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";
import { giftCardSku, giftCardTitle } from "../components/GiftCartItem";
import { useGiftChoiceStore } from "../giftChoiceStore";
import { readGiftAwards, type PromotionGiftAward, type PromotionGiftLine, type PromotionSnapshotV1 } from "../types/promotions";
import { awaitingGiftChoice, canChangeGift, giftAwardCode, giftNotice, unavailableGiftName } from "../utils/giftWithPurchase";
import { useGiftCatalogMap, type GiftCatalogHit } from "./useGiftCatalog";

export type GiftAwardView =
  | { kind: "notice"; key: string; message: string }
  | { kind: "choose"; key: string; open: () => void }
  | {
      kind: "awarded";
      key: string;
      gifts: Array<{
        key: string;
        line: PromotionGiftLine;
        product: GiftCatalogHit | null | undefined;
        title: string;
        sku: string | null;
        imageUrl: string | null;
        /** The gift's product page, like any bag line; null when it has none. */
        href: string | null;
        /** Catalog value of the gift (struck through); the shopper pays nothing. */
        listPrice: number | null;
        /** Null when neither the gift nor the bag names a currency (`listPrice` is then null). */
        currency: string | null;
      }>;
      /** Customer-choice gift that can be swapped (opens the gift chooser). */
      change: (() => void) | null;
    };

function viewOf(
  award: PromotionGiftAward,
  index: number,
  catalog: Map<string, GiftCatalogHit>,
  currency: string | null,
  t: Translator,
): GiftAwardView {
  const key = `${award.promotionCode ?? "gift"}-${index}`;
  const notice = giftNotice(award, t, unavailableGiftName(award, catalog));
  if (notice) return { kind: "notice", key, message: notice };
  const open = () => useGiftChoiceStore.getState().open(giftAwardCode(award));
  if (awaitingGiftChoice(award)) return { kind: "choose", key, open };
  return {
    kind: "awarded",
    key,
    gifts: award.giftItems.map((line) => {
      const product = catalog.get(line.sku);
      const money = firstCurrencyCode(product?.currency, currency);
      return {
        key: `${line.tierId ?? "gift"}-${line.sku}`,
        line,
        product,
        title: giftCardTitle(line, product, t),
        sku: giftCardSku(line, product),
        imageUrl: product?.imageUrl || line.imageUrl || null,
        href: product?.slug ? `/products/${product.slug}` : null,
        listPrice: money && product?.price != null && product.price > 0 ? product.price * line.quantity : null,
        currency: money,
      };
    }),
    change: canChangeGift(award) ? open : null,
  };
}

/**
 * Free gifts (gift with purchase) in the bag or a checkout quote: notices,
 * "choose your gift" prompts and awarded gift lines with their catalog data.
 */
/** `currency`: the bag's (or quote's) currency; null when not known — never a default one. */
export function useGiftAwards(snapshot: PromotionSnapshotV1 | null | undefined, currency: string | null) {
  const t = useShopCopy();
  const fromStore = useCartStore((s) => s.promotions);
  const data = snapshot ?? fromStore;
  const awards = readGiftAwards(data);
  const catalog = useGiftCatalogMap(
    awards.flatMap((award) => [
      ...award.giftItems,
      ...award.choices,
      ...(award.unavailableSkus ?? []),
    ]),
    currency,
  );
  return {
    awards,
    catalog,
    views: awards.map((award, index) => viewOf(award, index, catalog, currency, t)),
  };
}

/** What an award's gifts cost in the shop; 0 when the catalogue has no price for them. */
function giftWorth(award: PromotionGiftAward, catalog: Map<string, GiftCatalogHit>): number {
  let worth = 0;
  for (const line of award.giftItems) {
    const price = catalog.get(line.sku)?.price;
    if (price != null && price > 0) worth += price * line.quantity;
  }
  return worth;
}

/** The catalogue value of one offer's free gift, for its row in the summary; null when not known. */
export function useGiftOfferWorth(
  snapshot: PromotionSnapshotV1 | null | undefined,
  currency: string | null,
  code: string | null,
): number | null {
  const { awards, catalog } = useGiftAwards(snapshot, currency);
  const wanted = code?.trim().toUpperCase() ?? "";
  const worth = awards
    .filter((award) => award.promotionCode?.trim().toUpperCase() === wanted)
    .reduce((sum, award) => sum + giftWorth(award, catalog), 0);
  return worth > 0 ? worth : null;
}

/**
 * Total savings shown under the total (owner, 2026-12-11: "Count the gift"): the line offer savings plus
 * each free gift's catalogue value (the struck-out price on its gift line). Sale "was" prices are not
 * counted. `delivery`: what free delivery saves (`deliverySaving`), where its fee is struck out too.
 * Null while nothing is saved.
 */
export function useSavingsTotal(
  snapshot: PromotionSnapshotV1 | null | undefined,
  currency: string | null,
  linesSaving: number,
  delivery = 0,
): number | null {
  const { awards, catalog } = useGiftAwards(snapshot, currency);
  const gifts = awards.reduce((sum, award) => sum + giftWorth(award, catalog), 0);
  const total = Math.round((linesSaving + gifts + delivery) * 1000) / 1000;
  return total > 0 ? total : null;
}
