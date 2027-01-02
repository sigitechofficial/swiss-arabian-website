"use client";

import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { useState } from "react";
import { formatMoney } from "@/lib/format/money";
import type { Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { couponBox, couponError, couponHint } from "@/styles/cartChrome";
import { useLoyaltyAccount } from "../hooks/useLoyaltyAccount";
import { useLoyaltyRedemption } from "../hooks/useLoyaltyRedemption";
import { formatPoints, redemptionReasonText, type LoyaltyRedemptionView } from "../types/loyalty";
import { loyaltyRedemptionErrorMessage } from "../utils/redemptionErrors";

function availableCopy(
  quote: LoyaltyRedemptionView,
  worth: number | null,
  currency: string | null,
  t: Translator,
) {
  const points = t("loyalty.redeem.points", { count: quote.availablePoints, points: formatPoints(quote.availablePoints) });
  if (worth == null) return t("loyalty.redeem.available", { points });
  return t("loyalty.redeem.availableWorth", { points, worth: formatMoney(worth, currency) });
}

/**
 * Reward points on the bag and at checkout: one switch, on by default (owner, 2 Jan 2027).
 * The server uses the most points the order allows by itself; switching off keeps them for a
 * later order, switching on uses the most again. The shopper never types a number.
 */
export function LoyaltyRedemptionEditor({
  quoteOverride,
}: {
  quoteOverride?: unknown;
} = {}) {
  const t = useShopCopy();
  const marketCurrency = useMarketCurrency();
  const { quote, hidden, cartId, adjusted, apply, remove } = useLoyaltyRedemption({ quoteOverride });
  const { wallet } = useLoyaltyAccount();
  const [error, setError] = useState<string | null>(null);

  if (hidden || !quote) return null;

  const currency = quote.currencyCode ?? wallet.data?.currencyCode ?? marketCurrency;
  const worth = wallet.data?.availableValue ?? null;
  const on = quote.appliedPoints > 0;
  const canUse = quote.enabled && quote.eligible && quote.maxRedeemablePoints > 0;
  const busy = apply.isPending || remove.isPending;
  const ready = Boolean(cartId);
  const reasonText = !on && !canUse ? redemptionReasonText(quote, t) : null;
  const showSwitch = on || canUse;

  async function toggle(next: boolean) {
    if (!ready || busy) return;
    setError(null);
    try {
      if (next) await apply.mutateAsync(quote!.maxRedeemablePoints);
      else await remove.mutateAsync();
    } catch (caught) {
      setError(loyaltyRedemptionErrorMessage(caught, t));
    }
  }

  return (
    <div className={couponBox} data-loyalty-redemption="" data-on={on ? "" : undefined}>
      {showSwitch ? (
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block font-sans text-label font-medium text-[var(--ink)]">{t("loyalty.redeem.use")}</span>
            <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-caption text-[var(--ink-2)]">
              {on ? (
                <>
                  <span>{t("loyalty.redeem.applied", { count: quote.appliedPoints, points: formatPoints(quote.appliedPoints) })}</span>
                  {quote.appliedAmount > 0 ? (
                    <span className="font-medium text-[var(--copper)] tabular-nums" dir="ltr">
                      −{formatMoney(quote.appliedAmount, currency)}
                    </span>
                  ) : null}
                </>
              ) : (
                <span>{availableCopy(quote, worth, currency, t)}</span>
              )}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            name="use-reward-points"
            aria-checked={on}
            aria-busy={busy || undefined}
            checked={on}
            disabled={busy || !ready}
            onChange={(event) => void toggle(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`relative inline-flex h-6 w-11 flex-none items-center rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--copper)] ${
              on ? "bg-[var(--copper)]" : "bg-black/15"
            } ${busy ? "opacity-60" : ""}`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                on ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-0.5 rtl:-translate-x-0.5"
              }`}
            />
          </span>
        </label>
      ) : null}
      {adjusted && on ? (
        <p className={couponHint} role="status">
          {t("loyalty.redeem.adjusted")}
        </p>
      ) : null}
      {reasonText ? (
        <>
          <p className="m-0 font-sans text-label font-medium text-[var(--ink)]">{t("loyalty.redeem.title")}</p>
          <p className={couponHint}>{reasonText}</p>
        </>
      ) : null}
      {error ? (
        <p className={couponError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
