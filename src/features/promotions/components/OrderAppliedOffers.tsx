"use client";

import { formatMoney } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { shopperLabel } from "../utils/shopperLabel";

/** One offer an order got, named as it was when the order was placed (backend `appliedOffers`). */
export type OrderAppliedOffer = {
  code: string;
  label: string;
  labels?: Record<string, string> | null;
  amount: string;
  level: string;
};

/**
 * The order's own offers in its summary, one totals row each ("10% off · spend ⃃400+  −⃃59.88"):
 * the names frozen with the order, in the page's language (QA-97), whole and isolated so a
 * name in another script never reorders its amount. Gifts and delivery offers (no amount) are
 * shown elsewhere in the summary.
 */
export function OrderAppliedOffers({
  offers,
  currency,
  amountClassName,
}: {
  offers: readonly OrderAppliedOffer[] | null | undefined;
  currency: string;
  amountClassName?: string;
}) {
  const locale = useShopLocale();
  const rows = (offers ?? []).filter((offer) => offer.level !== "SHIPPING" && Number(offer.amount) > 0);
  if (!rows.length) return null;
  return (
    <>
      {rows.map((offer, index) => (
        <div key={`${offer.code}-${index}`}>
          <dt className="min-w-0 [overflow-wrap:anywhere]">
            <bdi>{shopperLabel(offer, locale) || offer.code}</bdi>
          </dt>
          <dd className={amountClassName}>
            <bdi dir="ltr">−{formatMoney(Number(offer.amount), currency)}</bdi>
          </dd>
        </div>
      ))}
    </>
  );
}
