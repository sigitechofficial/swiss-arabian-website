"use client";

import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";
import { MarketFlag } from "./MarketFlag";

export type MarketSwitchSide = {
  /** The market's name as the shopper reads it. */
  name: string;
  /** Its country (ISO), for the flag drawn as in the header; null when unknown. */
  countryCode?: string | null;
  /** Serves many countries: a globe instead of the flag. */
  manyCountries?: boolean;
  /** The currency its prices are in, when known. */
  currency?: string | null;
};

/**
 * Asked before the market changes while the bag holds items (UAE-G862: the bag was swapped for the
 * other market's without a word). Each market has its own bag and prices; the current one is kept.
 * Says what happens in numbers (owner 2026-12-12): this market's bag, its items and total, kept for
 * when the shopper comes back, and the other market's currency. "Stay" is the strongest button and
 * the safe answer (Escape, Back, the backdrop). The shared decision dialog, in each brand's look.
 */
export function MarketSwitchConfirm({
  current,
  target,
  onConfirm,
  onCancel,
}: {
  /** The market the shopper is in now. */
  current: MarketSwitchSide;
  /** The market asked for; null: nothing to ask. */
  target: MarketSwitchSide | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useShopCopy();
  const count = useCartStore((s) => s.lines.reduce((sum, line) => sum + line.quantity, 0));
  const totals = useCartStore((s) => s.totals);
  if (!target) return null;
  const amount = totals?.amountPayable ?? totals?.total ?? null;
  const total = amount != null && amount > 0 ? formatMoney(amount, totals?.currency ?? current.currency ?? null) : null;
  // The flag as an image, as in the header: Windows draws flag emoji as two letters ("KW").
  const flag =
    target.countryCode || target.manyCountries ? (
      <span className="me-2 inline-block">
        <MarketFlag market={target} width={24} height={18} className="inline-block h-[18px] w-6 rounded-[2px] align-[-2px] object-cover" eager />
      </span>
    ) : null;
  return (
    <DecisionDialog
      open
      zIndexClass="z-[1300]"
      title={
        <>
          {flag}
          {t("market.switchConfirm.title", { market: target.name })}
        </>
      }
      intro={
        <>
          <p dir="auto" className="m-0">
            {total
              ? t("market.switchConfirm.bagKept", { count, current: current.name, total })
              : t("market.switchConfirm.body", { current: current.name })}
          </p>
          {target.currency ? (
            <p dir="auto" className="m-0 mt-2">{t("market.switchConfirm.currency", { market: target.name, currency: target.currency })}</p>
          ) : null}
        </>
      }
      primary={{ label: t("market.switchConfirm.stay", { market: current.name }), onClick: onCancel }}
      secondary={{ label: t("market.switchConfirm.switch", { market: target.name }), onClick: onConfirm }}
      onDismiss={onCancel}
    />
  );
}
