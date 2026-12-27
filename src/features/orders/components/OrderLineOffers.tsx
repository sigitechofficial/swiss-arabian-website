"use client";

import type { ReactNode } from "react";
import { BundleLinePill } from "@/features/promotions/components/BundleLinePill";
import { LineOfferTags } from "@/features/promotions/components/LineOfferTags";
import { PromoLinePrice } from "@/features/promotions/components/PromoLinePrice";
import type { PromotionSnapshotV1 } from "@/features/promotions/types/promotions";
import {
  setBundleLinePill,
  type BundleLinePill as BundleLinePillFact,
} from "@/features/promotions/utils/setBundlePresentation";
import { lineMerchandiseDiscount, linePrices } from "@/features/promotions/utils/lineMerchandiseDiscount";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { giftLineWorth } from "../utils/giftWorth";

/**
 * An order line as the bag's offer pieces read it. The order's `promotions` (backend
 * `orderStorefrontPromotions`) key every line by its order line id, frozen when the order was
 * placed, so the bag's own LineOfferTags, BundleLinePill and PromoLinePrice describe it unchanged.
 */
export type OrderLineForOffers = {
  orderLineId: string;
  sku: string;
  unitPrice: string;
  quantity: string;
  currencyCode?: string | null;
  /** The line after its offers, from the order itself. */
  discountedAmount?: string | null;
  isGift?: boolean;
  giftOfferLabel?: string | null;
};

export function orderLineRef(line: Pick<OrderLineForOffers, "orderLineId" | "sku">) {
  return { cartItemId: line.orderLineId, sku: line.sku };
}

/** The line's bundle pill, as the bag words it ("Bundle · 15% off"). */
export function orderLinePill(
  promotions: PromotionSnapshotV1 | null | undefined,
  line: Pick<OrderLineForOffers, "orderLineId" | "sku">,
  locale: string,
): BundleLinePillFact | null {
  return setBundleLinePill(promotions, orderLineRef(line), null, locale);
}

/** The line's price before and after its offers, as the bag works it out (`sale` null: no offer). */
export function orderLinePrices(
  promotions: PromotionSnapshotV1 | null | undefined,
  line: OrderLineForOffers,
  currency: string,
): { list: number; sale: number | null } {
  const lineCurrency = line.currencyCode || currency;
  const quantity = Number.parseInt(line.quantity, 10) || 1;
  const discount = lineMerchandiseDiscount(promotions, orderLineRef(line), lineCurrency);
  return linePrices(Number(line.unitPrice) * quantity, discount, lineCurrency);
}

/**
 * One amount for a line shown without its list price (a cancelled line, the payment page). The
 * units of a part-cancelled line sit on a line of their own, which the frozen `promotions` do not
 * know: the order's own amount then says what they cost.
 */
export function orderLineAmount(
  promotions: PromotionSnapshotV1 | null | undefined,
  line: OrderLineForOffers,
  currency: string,
): number {
  if (line.isGift) return 0;
  const { list, sale } = orderLinePrices(promotions, line, currency);
  return sale ?? (line.discountedAmount == null ? list : Number(line.discountedAmount));
}

/**
 * What the bag showed with a product, under an order line (Swiss Arabian): its bundle pill and its
 * offer tags (name · saving), a bundle offer named by its pill only (QA-132). A free gift names
 * the offer it came from. Nothing for a line without offers.
 */
export function OrderLineOffers({
  promotions,
  line,
  currency,
  locale,
  className,
  pill = (fact) => <BundleLinePill pill={fact} className="mt-1" />,
  tags,
}: {
  promotions: PromotionSnapshotV1 | null | undefined;
  line: OrderLineForOffers;
  currency: string;
  locale: string;
  className?: string;
  /** The brand's bundle pill (Sapil: SapilBundlePill). */
  pill?: (fact: BundleLinePillFact | null) => ReactNode;
  /** The brand's offer tags (Sapil: SapilLineOfferTags); default the shared LineOfferTags. */
  tags?: (input: { snapshot: PromotionSnapshotV1 | null | undefined; line: { cartItemId: string; sku: string }; currency: string }) => ReactNode;
}) {
  const lineCurrency = line.currencyCode || currency;
  if (line.isGift) {
    const name = line.giftOfferLabel?.trim();
    return name ? (
      <p className={`m-0 mt-1 text-caption text-[var(--ink-2)] ${className ?? ""}`}>
        <bdi>{name}</bdi>
      </p>
    ) : null;
  }
  const ref = orderLineRef(line);
  return (
    <div className={className}>
      {pill(orderLinePill(promotions, line, locale))}
      {tags ? (
        tags({ snapshot: promotions, line: ref, currency: lineCurrency })
      ) : (
        <LineOfferTags snapshot={promotions} line={ref} currency={lineCurrency} className="mt-1" />
      )}
    </div>
  );
}

/** The order line's price as the bag shows it: struck-through list price above the offer price. */
export function OrderLinePrice({
  promotions,
  line,
  currency,
  className,
}: {
  promotions: PromotionSnapshotV1 | null | undefined;
  line: OrderLineForOffers;
  currency: string;
  className: string;
}) {
  return (
    <PromoLinePrice
      snapshot={promotions}
      className={className}
      line={{
        ...orderLineRef(line),
        unitPrice: Number(line.unitPrice),
        quantity: Number.parseInt(line.quantity, 10) || 1,
        currency: line.currencyCode || currency,
      }}
    />
  );
}

/** A free gift's price: "Free" under its normal price struck through, as a sale line shows it. */
export function OrderGiftPrice({
  line,
  currency,
  className,
}: {
  line: OrderLineForOffers;
  currency: string;
  className: string;
}) {
  const t = useShopCopy();
  const worth = giftLineWorth(line);
  return (
    <p className={`${className} m-0 flex flex-col items-end gap-1`}>
      {worth != null ? (
        <s className="text-caption leading-none font-medium text-[rgb(33_33_33/0.45)]" dir="ltr">
          <span className="sr-only">{t("catalog.markdown.wasPrice")} </span>
          {formatMoney(worth, line.currencyCode || currency)}
        </s>
      ) : null}
      <span className="text-caption leading-none">{t("orders.free")}</span>
    </p>
  );
}
