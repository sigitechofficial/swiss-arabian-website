"use client";

import { showsDistinctSize } from "@/features/cart/utils/showsDistinctSize";
import { atLineLimit } from "@/features/cart/utils/lineLimit";
import type { GiftAwardView } from "@/features/promotions/hooks/useGiftAwards";
import type { PromotionSnapshotV1 } from "@/features/promotions";
import { lineMerchandiseDiscount, linePrices } from "@/features/promotions/utils/lineMerchandiseDiscount";
import type { CartLine } from "@/stores/useCartStore";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { DEFAULT_TILE, type SapilMoney } from "../commerce/shared";
import type { SapilBagGiftData, SapilBagLineData, SapilFreeDelivery } from "./SapilBagDrawerView";
import type { BagFreeDelivery } from "@/features/promotions/types/promotions";
import type { BundleLinePill } from "@/features/promotions/utils/setBundlePresentation";

/** Product page of a bag line (lines added before the slug is known stay unlinked). */
export function lineHref(line: Pick<CartLine, "slug">): string {
  return line.slug ? `/products/${encodeURIComponent(line.slug)}` : "#";
}

/** Line total after the quote's merchandise discount, and the full price when it was reduced. */
export function linePriceParts(
  line: CartLine,
  snapshot: PromotionSnapshotV1 | null | undefined,
  fallback?: PromotionSnapshotV1 | null,
) {
  const discount =
    lineMerchandiseDiscount(snapshot, line, line.currency) || lineMerchandiseDiscount(fallback, line, line.currency);
  return linePrices(line.unitPrice * line.quantity, discount, line.currency);
}

/** Cart lines → the drawer / bag page rows. Every price comes from the cart API. */
export function toBagLineData(input: {
  lines: CartLine[];
  promotions: PromotionSnapshotV1 | null | undefined;
  /** The line's one bundle pill in the page's language (shared setBundleLinePill, QA-122). */
  bundlePill: (line: CartLine) => BundleLinePill | null;
  money: SapilMoney;
  t: SapilTranslator;
}): SapilBagLineData[] {
  const { lines, promotions, bundlePill, money, t } = input;
  return lines.map((line) => {
    const prices = linePriceParts(line, promotions);
    const unavailable = line.isSellable === false;
    const unit = money(line.unitPrice, line.currency);
    const each = line.quantity > 1 ? t("bag.each", { price: unit }) : unit;
    return {
      key: line.cartItemId ?? line.variantId,
      name: line.title,
      href: lineHref(line),
      imageSrc: line.imageUrl,
      detail: [showsDistinctSize(line.title, line.sizeLabel) ? line.sizeLabel : null, each].filter(Boolean).join(" · "),
      tile: DEFAULT_TILE,
      quantity: line.quantity,
      max: line.maxQuantity,
      unavailable,
      total: unavailable ? t("bag.unavailable") : money(prices.sale ?? prices.list, line.currency),
      was: !unavailable && prices.sale != null ? money(prices.list, line.currency) : undefined,
      pill: bundlePill(line),
      stockNote:
        atLineLimit(line) && line.maxQuantity != null
          ? t(line.limitedBy === "LINE_LIMIT" ? "bag.lineLimit" : "bag.stockLimit", { count: line.maxQuantity })
          : undefined,
    };
  });
}

/** Free-gift awards → drawer gift rows. */
export function toBagGiftData(views: GiftAwardView[], money: SapilMoney): SapilBagGiftData[] {
  return views.map((view) => {
    if (view.kind === "notice") return view;
    if (view.kind === "choose") return { kind: "choose", key: view.key, onChoose: view.open };
    return {
      kind: "awarded",
      key: view.key,
      gifts: view.gifts.map((gift) => ({
        key: gift.key,
        name: gift.title,
        imageSrc: gift.imageUrl ?? undefined,
        quantity: gift.line.quantity,
        listPrice: gift.listPrice != null ? money(gift.listPrice, gift.currency) : undefined,
      })),
      onChange: view.change ?? undefined,
    };
  });
}

/**
 * The free-delivery card (UAE-G449). A bag with lines shows the bag quote's own `freeDelivery`
 * block; an empty bag shows the market's standard method line ("Free Standard delivery over …").
 * Nothing is compared or worked out here. Null: no card.
 */
export function toFreeDelivery(input: {
  empty: boolean;
  bag: BagFreeDelivery;
  start: { threshold: number; methodName: string } | null;
  /** The bag's (or market's) currency; null when not known. */
  currency: string | null;
  money: SapilMoney;
}): SapilFreeDelivery | null {
  const { empty, bag, start, currency, money } = input;
  if (empty) {
    return start ? { state: "start", threshold: money(start.threshold, currency), method: start.methodName } : null;
  }
  const method = bag.source === "METHOD_THRESHOLD" ? (bag.method?.name ?? null) : null;
  const shown = bag.currencyCode ?? currency;
  if (bag.state === "UNLOCKED") return { state: "unlocked", method };
  if (bag.state !== "IN_PROGRESS") return null;
  return {
    state: "progress",
    remaining: money(bag.remaining, shown),
    threshold: money(bag.threshold, shown),
    percent: bag.progressPercent,
    method,
  };
}

/**
 * The drawer's and bag page's Delivery row (Azure decision-5 re-test, finding 4): the quote's own
 * delivery amount when it has one; "Free" once the bag has free delivery (an offer, or the standard
 * method's own threshold: the method checkout picks by default); below that the standard method's fee
 * from the market (admin Markets → Shipping); "At checkout" only when no fee is known.
 */
export function deliveryRowValue(input: {
  /** the quote's delivery amount; null while it has none */
  quoted: number | null;
  /** the bag's free delivery is unlocked (server decision, UAE-G449) */
  unlocked: boolean;
  /** the market's standard method fee ("15", "0"); null when not set */
  standardFee: string | null | undefined;
  currency: string | null;
  money: SapilMoney;
  t: SapilTranslator;
}): string {
  const { quoted, unlocked, standardFee, currency, money, t } = input;
  if (quoted != null && quoted > 0) return money(quoted, currency);
  if (unlocked || quoted === 0) return t("bag.deliveryFree");
  const fee = standardFee == null || standardFee.trim() === "" ? NaN : Number(standardFee);
  if (Number.isFinite(fee)) return fee > 0 ? money(fee, currency) : t("bag.deliveryFree");
  return t("bag.deliveryAtCheckout");
}

/**
 * The codes of the bundle offers a line is part of (the applied offers whose set-bundle lines name
 * it). Their pill already says the line is in the bundle and what it saves, so the line's offer tags
 * leave them out: one tag per offer per line (QA-132).
 */
export function bundleOfferCodes(
  snapshot: PromotionSnapshotV1 | null | undefined,
  line: { cartItemId?: string | null; sku?: string | null },
): string[] {
  const codes: string[] = [];
  for (const applied of snapshot?.applied ?? []) {
    const progress = applied.metadata?.setBundle as { lines?: Array<{ ref?: string | null; sku?: string | null }> } | undefined;
    const inBundle = (progress?.lines ?? []).some((row) =>
      line.cartItemId ? row.ref === line.cartItemId : Boolean(line.sku && row.sku === line.sku),
    );
    if (inBundle && applied.code) codes.push(applied.code);
  }
  return codes;
}
