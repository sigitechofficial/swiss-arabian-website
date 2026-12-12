"use client";

import { DecisionDialog } from "@/components/ui/DecisionDialog";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCartStore } from "@/stores/useCartStore";

export type MarketSwitchSide = {
  /** The market's name as the shopper reads it. */
  name: string;
  /** Its flag (emoji), when known. */
  flag?: string | null;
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
  const named = (side: MarketSwitchSide) => (side.flag ? `${side.flag} ${side.name}` : side.name);
  return (
    <DecisionDialog
      open
      zIndexClass="z-[1300]"
      title={t("market.switchConfirm.title", { market: named(target) })}
      intro={
        <>
          <p className="m-0">
            {total
              ? t("market.switchConfirm.bagKept", { count, current: current.name, total })
              : t("market.switchConfirm.body", { current: current.name })}
          </p>
          {target.currency ? (
            <p className="m-0 mt-2">{t("market.switchConfirm.currency", { market: target.name, currency: target.currency })}</p>
          ) : null}
        </>
      }
      primary={{ label: t("market.switchConfirm.stay", { market: current.name }), onClick: onCancel }}
      secondary={{ label: t("market.switchConfirm.switch", { market: target.name }), onClick: onConfirm }}
      onDismiss={onCancel}
    />
  );
}
