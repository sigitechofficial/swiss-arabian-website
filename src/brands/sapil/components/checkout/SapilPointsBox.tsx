"use client";

import { useState } from "react";
import { useLoyaltyAccount } from "@/features/loyalty/hooks/useLoyaltyAccount";
import { useLoyaltyRedemption } from "@/features/loyalty/hooks/useLoyaltyRedemption";
import { formatPoints } from "@/features/loyalty/types/loyalty";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { ApiClientError } from "@/lib/api/apiError";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { useSapilCopy, type SapilTranslator } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { cx } from "../../ui/shared";
import { useSapilMoney } from "../commerce/shared";

/** Backend reason / error codes that have Sapil copy (en + ar). */
const REASONS = new Set([
  "REDEMPTION_DISABLED",
  "BELOW_MINIMUM",
  "INVALID_INCREMENT",
  "INSUFFICIENT_POINTS",
  "EXCEEDS_ORDER_COVERAGE",
  "REDEMPTION_NOT_AVAILABLE_WITH_CURRENT_OFFERS",
  "RESERVATION_EXPIRED",
  "REDEMPTION_EXPIRED",
  "CART_NOT_QUALIFIED",
  "PRICING_CHANGED",
]);

/** A reason code in the shopper's language; null when we have no copy for it. */
export function pointsReasonText(t: SapilTranslator, code: string | null | undefined): string | null {
  const key = code?.trim().toUpperCase();
  if (!key || !REASONS.has(key)) return null;
  return t(`checkout.pointsReason_${key}` as SapilCopyKey);
}

function errorText(t: SapilTranslator, error: unknown): string {
  if (error instanceof ApiClientError) {
    return pointsReasonText(t, error.code) ?? pointsReasonText(t, error.message) ?? t("checkout.pointsError");
  }
  return t("checkout.pointsError");
}

/**
 * Reward points on the bag and at checkout (shared redemption logic, as Swiss Arabian's): one
 * switch, on by default (owner, 2 Jan 2027). The server uses the most points the order allows by
 * itself; switching off keeps them for a later order, switching on uses the most again. Signed-in
 * members only; hidden when the market has no loyalty programme, and while the brand's `loyalty`
 * feature is off. Points are reserved on the cart, so the checkout and the order pick them up.
 */
export function SapilPointsBox({ quoteOverride }: { quoteOverride?: unknown }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const marketCurrency = useMarketCurrency();
  const { quote, hidden, cartId, adjusted, apply, remove } = useLoyaltyRedemption({ quoteOverride });
  const { wallet } = useLoyaltyAccount();
  const [error, setError] = useState<string | null>(null);

  if (!brandFeatureEnabled("loyalty") || hidden || !quote) return null;

  const currency = quote.currencyCode ?? wallet.data?.currencyCode ?? marketCurrency;
  const worth = wallet.data?.availableValue ?? null;
  const on = quote.appliedPoints > 0;
  const canUse = quote.enabled && quote.eligible && quote.maxRedeemablePoints > 0;
  const busy = apply.isPending || remove.isPending;
  const ready = Boolean(cartId);
  const reason = !on && !canUse ? (pointsReasonText(t, quote.reason) ?? quote.reasonMessage) : null;
  if (!on && !canUse && !reason) return null;
  const available = formatPoints(quote.availablePoints);

  async function toggle(next: boolean) {
    if (!ready || busy) return;
    setError(null);
    try {
      if (next) await apply.mutateAsync(quote!.maxRedeemablePoints);
      else await remove.mutateAsync();
    } catch (caught) {
      setError(errorText(t, caught));
    }
  }

  return (
    <section data-sapil="points" aria-labelledby="co-points-title" className="mt-[16px] rounded-[8px] bg-sapil-sand p-[16px]">
      {on || canUse ? (
        <label className="flex cursor-pointer items-center justify-between gap-[16px]">
          <span className="min-w-0">
            <span id="co-points-title" className="block font-sapil-sans font-[500] text-[14px] leading-normal">
              {t("checkout.pointsUse")}
            </span>
            <span className="mt-[2px] flex flex-wrap items-baseline gap-x-[6px] text-[13px] text-sapil-ink-2">
              {on ? (
                <>
                  <span>{t("checkout.pointsApplied", { points: formatPoints(quote.appliedPoints) })}</span>
                  {quote.appliedAmount > 0 ? (
                    <span className="text-sapil-ok tabular-nums">−{money(quote.appliedAmount, currency)}</span>
                  ) : null}
                </>
              ) : (
                <span>
                  {worth != null
                    ? t("checkout.pointsAvailableWorth", { points: available, amount: money(worth, currency) })
                    : t("checkout.pointsAvailable", { points: available })}
                </span>
              )}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            name="use-reward-points"
            aria-checked={on}
            aria-busy={busy || undefined}
            aria-describedby="co-points-msg"
            checked={on}
            disabled={busy || !ready}
            onChange={(event) => void toggle(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={cx(
              "relative inline-flex h-[24px] w-[44px] flex-none items-center rounded-full transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sapil-ink",
              on ? "bg-sapil-ink" : "bg-sapil-line-2",
              busy && "opacity-60",
            )}
          >
            <span
              className={cx(
                "inline-block h-[20px] w-[20px] rounded-full bg-sapil-white shadow-[0_1px_3px_rgba(0,0,0,.2)] transition-transform",
                on ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-[2px] rtl:-translate-x-[2px]",
              )}
            />
          </span>
        </label>
      ) : (
        <h3 id="co-points-title" className="font-sapil-sans font-[500] text-[14px] leading-normal">
          {t("checkout.pointsTitle")}
        </h3>
      )}
      {adjusted && on ? (
        <p role="status" className="text-[13px] text-sapil-ink-2 mt-[6px]">
          {t("checkout.pointsAdjusted")}
        </p>
      ) : null}
      {reason ? <p className="text-[13px] text-sapil-ink-2 mt-[4px]">{reason}</p> : null}
      <p id="co-points-msg" role="alert" className="text-[13px] text-sapil-sale mt-[6px] empty:hidden">
        {error}
      </p>
    </section>
  );
}
