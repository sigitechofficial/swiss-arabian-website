"use client";

import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { formatMoney } from "@/lib/format/money";
import { BusySweep } from "@/components/ui/BusyContent";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useCartStore } from "@/stores/useCartStore";
import { useGiftOfferWorth } from "../hooks/useGiftAwards";
import { WasAmount } from "./WasAmount";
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
  compact = false,
  busy = false,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  /** Checkout lists the free gift as an order line, so its "Applied" row would repeat it. */
  hideGifts?: boolean;
  /**
   * The bag: each offer that ends says when (UAE-G103), from the market's live offers. Not for a
   * past order, where today's end date would mean nothing.
   */
  showEnds?: boolean;
  /**
   * One totals-style row per offer ("10% off · spend ⃃400+  −⃃59.88"), no box or heading: the
   * checkout summary, where the totals must stay in view (QA-73, QA-82).
   */
  compact?: boolean;
  /** The totals are being worked out again (checkout): each offer's figure sweeps (QA-72). */
  busy?: boolean;
}) {
  return showEnds ? (
    <AppliedWithEnds snapshot={snapshot} hideGifts={hideGifts} compact={compact} busy={busy} />
  ) : (
    <AppliedList snapshot={snapshot} hideGifts={hideGifts} endsOf={() => null} compact={compact} busy={busy} />
  );
}

/** A free gift's row: its value struck out, then "Free", so the savings below add up from the rows. */
function GiftRowValue({
  snapshot,
  currency,
  code,
  fallback,
}: {
  snapshot: PromotionSnapshotV1 | null | undefined;
  currency: string | null;
  code: string | null;
  /** When the gift's value is not known. */
  fallback: string;
}) {
  const t = useShopCopy();
  const worth = useGiftOfferWorth(snapshot, currency, code);
  if (worth == null) return <>{fallback}</>;
  return (
    <>
      <WasAmount>{formatMoney(worth, currency)}</WasAmount>
      {t("orders.free")}
    </>
  );
}

/** The live offers of the market give each applied offer's end date, in the market's clock. */
function AppliedWithEnds({
  snapshot,
  hideGifts,
  compact,
  busy,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  hideGifts: boolean;
  compact: boolean;
  busy: boolean;
}) {
  const endsOf = useOfferEnds();
  return <AppliedList snapshot={snapshot} hideGifts={hideGifts} endsOf={endsOf} compact={compact} busy={busy} />;
}

function AppliedList({
  snapshot,
  hideGifts,
  endsOf,
  compact = false,
  busy = false,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  hideGifts: boolean;
  endsOf: EndsOf;
  compact?: boolean;
  busy?: boolean;
}) {
  const t = useShopCopy();
  const marketCurrency = useMarketCurrency();
  const fromStore = useCartStore((s) => s.promotions);
  const data = snapshot ?? fromStore;
  const locale = useShopLocale();
  const rows = appliedOfferRows(data, { hideGifts, t, locale });
  if (!rows.length) return null;
  const currency = data?.context?.currencyCode ?? marketCurrency;

  if (compact) {
    return (
      <ul className="m-0 mb-3 flex list-none flex-col gap-1 p-0 text-body-sm text-[var(--ink)]" aria-label={t("promotions.applied.list")}>
        {rows.map((row) => {
          const ends = endsOf(row.code);
          return (
          <li className="flex items-baseline justify-between gap-3" key={row.key}>
            {/* Wraps rather than cutting the name (QA-82, QA-92 at 375); isolated (QA-97). */}
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <bdi>{row.label}</bdi>
              {ends ? <span className="text-caption text-[var(--ink-2)]"> · {ends}</span> : null}
              {row.note ? <span className="block text-caption text-[var(--ink-2)]">{row.note}</span> : null}
            </span>
            <span className={`shrink-0 tabular-nums ${busy ? "relative overflow-hidden" : ""}`} dir="ltr" data-busy-figure={busy || undefined}>
              {row.gift ? (
                <GiftRowValue snapshot={data} currency={currency} code={row.code} fallback={row.status ?? t("promotions.applied.status")} />
              ) : row.kind === "status" ? (row.status ?? t("promotions.applied.status")) : `−${formatMoney(row.amount, currency)}`}
              {busy ? <BusySweep /> : null}
            </span>
          </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className={promoAppliedList} aria-label={t("promotions.applied.list")}>
      <li className={promoAppliedHeading} aria-hidden="true">
        {t("promotions.applied.list")}
      </li>
      {rows.map((row) => {
        const ends = endsOf(row.code);
        return (
          <li className={promoAppliedRow} key={row.key}>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <bdi>{row.label}</bdi>
              {ends ? <span className="block text-caption opacity-75">{ends}</span> : null}
              {row.note ? <span className="block text-caption text-[var(--ink-2)]">{row.note}</span> : null}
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
