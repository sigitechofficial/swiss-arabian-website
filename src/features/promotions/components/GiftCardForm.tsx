"use client";

import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format/money";
import { firstOwnText } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopHasOwnText } from "@/lib/i18n/ShopLocaleProvider";
import { useCartStore } from "@/stores/useCartStore";
import type { CheckoutSessionResponse } from "@/features/checkout/types/checkout";
import { useGiftCardMutations } from "../hooks/useGiftCardMutations";
import {
  visibleGiftCards,
  type PromotionSnapshotV1,
} from "../types/promotions";
import { giftCardErrorMessage } from "../utils/giftCardErrors";
import {
  couponApplied,
  couponAppliedAmt,
  couponAppliedCode,
  couponAppliedName,
  couponAppliedRemove,
  couponCheck,
  couponError,
  couponForm,
  couponHint,
} from "@/styles/cartChrome";
import { BusyLabel } from "@/components/ui/BusyContent";
import { CouponFold } from "./CouponFold";

export function GiftCardForm({
  snapshot,
  extraGiftCards,
  checkoutSessionId,
  onCheckoutSession,
}: {
  snapshot?: PromotionSnapshotV1 | null;
  extraGiftCards?: unknown;
  checkoutSessionId?: string | null;
  onCheckoutSession?: (
    session: CheckoutSessionResponse,
  ) => void | Promise<void>;
}) {
  const fromStore = useCartStore((s) => s.promotions);
  const totals = useCartStore((s) => s.totals);
  const data = snapshot ?? fromStore;
  const cards = visibleGiftCards(data, extraGiftCards);
  const marketCurrency = useMarketCurrency();
  const currency =
    data?.context?.currencyCode ?? totals?.currency ?? marketCurrency;
  const {
    apply,
    remove,
    balance,
    cartId,
    checkoutSessionId: sessionId,
  } = useGiftCardMutations({
    checkoutSessionId,
    onCheckoutSession,
  });

  const t = useShopCopy();
  const hasOwn = useShopHasOwnText();
  // "Redeem a gift card" where this language has it; until it is translated, the plain "Gift card".
  const openLabel = t(firstOwnText(hasOwn, ["promotions.giftCard.redeem", "promotions.giftCard.label"] as const));
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [balanceNote, setBalanceNote] = useState<string | null>(null);

  const ready = Boolean(sessionId || cartId);
  const busy = apply.isPending || remove.isPending || balance.isPending;

  async function onApply(event: FormEvent) {
    event.preventDefault();
    const next = code.trim();
    if (!next || !ready) return;
    setFieldError(null);
    setBalanceNote(null);
    try {
      await apply.mutateAsync(next);
      setCode("");
    } catch (error) {
      setFieldError(giftCardErrorMessage(error, t));
    }
  }

  async function onRemove(usageId?: string | null) {
    setFieldError(null);
    try {
      await remove.mutateAsync(usageId);
    } catch (error) {
      setFieldError(giftCardErrorMessage(error, t));
    }
  }

  async function onCheck() {
    const next = code.trim();
    if (!next) return;
    setFieldError(null);
    try {
      const result = await balance.mutateAsync(next);
      const remaining = Number(result.remainingBalance);
      const label = result.maskedCode || t("promotions.giftCard.label");
      setBalanceNote(
        Number.isFinite(remaining)
          ? t("promotions.giftCard.remaining", {
              card: label,
              amount: formatMoney(remaining, result.currencyCode || currency),
            })
          : t("promotions.giftCard.checked", { card: label }),
      );
    } catch (error) {
      setBalanceNote(null);
      setFieldError(giftCardErrorMessage(error, t));
    }
  }

  return (
    <CouponFold label={openLabel} asLink open={cards.length > 0}>
      {cards.map((card, index) => {
        const amount = Number(card.amount);
        return (
          <div
            className={couponApplied}
            key={card.usageId ?? card.maskedCode ?? index}
          >
            <div>
              <p className={couponAppliedName}>
                {card.maskedCode ? <bdi>{card.maskedCode}</bdi> : t("promotions.giftCard.label")}
              </p>
              <p className={couponAppliedCode}>{t("promotions.giftCard.appliedAsPayment")}</p>
            </div>
            {amount > 0 ? (
              <span className={couponAppliedAmt} dir="ltr">
                −{formatMoney(amount, card.currencyCode || currency)}
              </span>
            ) : null}
            <button
              aria-busy={Boolean(remove.isPending) || undefined}
              type="button"
              className={couponAppliedRemove}
              onClick={() => void onRemove(card.usageId)}
              disabled={busy}
            >
              <BusyLabel busy={Boolean(remove.isPending)} status={t("loyalty.redeem.removing")}>{t("account.remove")}</BusyLabel>
            </button>
          </div>
        );
      })}
      <form className={couponForm} onSubmit={(e) => void onApply(e)}>
        <input
          name="gift-card"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="characters"
          autoCorrect="off"
          enterKeyHint="done"
          aria-label={t("promotions.giftCard.code")}
          aria-invalid={fieldError ? true : undefined}
          placeholder={t("promotions.giftCard.placeholder")}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (fieldError) setFieldError(null);
            if (balanceNote) setBalanceNote(null);
          }}
          disabled={busy || !ready}
        />
        <button aria-busy={Boolean(apply.isPending) || undefined} type="submit" disabled={busy || !ready || !code.trim()}>
          <BusyLabel busy={Boolean(apply.isPending)} status={t("loyalty.redeem.applying")}>{t("loyalty.redeem.apply")}</BusyLabel>
        </button>
      </form>
      {/* What is left on the card, without using it. Only with a code to check (owner, 2026-12-17: alone
          under an empty field it said nothing, and answered a tap with an error). */}
      {code.trim() ? (
        <button type="button" className={couponCheck} onClick={() => void onCheck()} disabled={busy}>
          {balance.isPending ? t("checkout.confirmation.checking") : t("promotions.giftCard.checkBalance")}
        </button>
      ) : null}
      {balanceNote ? <p className={couponHint}>{balanceNote}</p> : null}
      {fieldError ? (
        <p className={couponError} role="alert">
          {fieldError}
        </p>
      ) : null}
    </CouponFold>
  );
}
