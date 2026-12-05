"use client";

import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";
import { useOfferEnds } from "../hooks/useOfferEnds";
import type { PromotionSnapshotV1 } from "../types/promotions";
import { appliedOfferRows } from "../utils/appliedOffers";
import { promoAppliedHeading, promoAppliedList, promoAppliedRow } from "@/styles/cartChrome";

type EndsOf = (code: string | null) => string | null;

/** Swiss Arabian's applied offers list (rows: appliedOfferRows, shared with every brand). */
export function AppliedCampaigns({
  snapshot,
  hideGifts = false,
  showEnds = false,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  /** Checkout lists the free gift as an order line, so its "Applied" row would repeat it. */
  hideGifts?: boolean;
  /**
   * The bag: each offer that ends says when (UAE-G103), from the market's live offers. Not for a
   * past order, where today's end date would mean nothing.
   */
  showEnds?: boolean;
}) {
  return showEnds ? (
    <AppliedWithEnds snapshot={snapshot} hideGifts={hideGifts} />
  ) : (
    <AppliedList snapshot={snapshot} hideGifts={hideGifts} endsOf={() => null} />
  );
}

/** The live offers of the market give each applied offer's end date, in the market's clock. */
function AppliedWithEnds({ snapshot, hideGifts }: { snapshot?: PromotionSnapshotV1 | null; hideGifts: boolean }) {
  const endsOf = useOfferEnds();
  return <AppliedList snapshot={snapshot} hideGifts={hideGifts} endsOf={endsOf} />;
}

function AppliedList({
  snapshot,
  hideGifts,
  endsOf,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  hideGifts: boolean;
  endsOf: EndsOf;
}) {
  const t = useShopCopy();
  const marketCurrency = useMarketCurrency();
  const fromStore = useCartStore((s) => s.promotions);
  const data = snapshot ?? fromStore;
  const rows = appliedOfferRows(data, { hideGifts, t });
  if (!rows.length) return null;
  const currency = data?.context?.currencyCode ?? marketCurrency;

  return (
    <ul className={promoAppliedList} aria-label={t("promotions.applied.list")}>
      <li className={promoAppliedHeading} aria-hidden="true">
        {t("promotions.applied.list")}
      </li>
      {rows.map((row) => {
        const ends = endsOf(row.code);
        return (
          <li className={promoAppliedRow} key={row.key}>
            <span>
              {row.label}
              {ends ? <span className="block text-[0.75rem] opacity-75">{ends}</span> : null}
            </span>
            {row.kind === "applied" ? (
              <span dir="ltr">{t("promotions.applied.amount", { amount: formatMoney(row.amount, currency) })}</span>
            ) : row.kind === "saving" ? (
              <span dir="ltr">
                {row.tierPercent ? `${t("promotions.applied.percentOff", { percent: row.tierPercent })} · ` : null}−{formatMoney(row.amount, currency)}
              </span>
            ) : (
              <span>{row.status ?? t("promotions.applied.status")}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
