"use client";

import { useMutation } from "@tanstack/react-query";
import { setCheckoutStoreCredit } from "@/features/checkout/api/checkout.service";
import type { CheckoutSessionResponse } from "@/features/checkout/types/checkout";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { formatMoney } from "@/lib/format/money";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

export type StoreCreditOptionProps = {
  session: CheckoutSessionResponse | null | undefined;
  /** What store credit pays of this order now. */
  applied: number;
  onCheckoutSession: (session: CheckoutSessionResponse) => void | Promise<void>;
};

/**
 * Shopify's "Apply store credit" at checkout, for both brands. Null when the shopper has none for this bag:
 * a guest, a shopper without a balance, and every shopper while no credit was given see nothing.
 */
export function useStoreCreditOption({ session, applied, onCheckoutSession }: StoreCreditOptionProps) {
  const t = useShopCopy();
  const change = useMutation({
    mutationFn: async (use: boolean) => {
      if (!session) return;
      await onCheckoutSession(await setCheckoutStoreCredit(session.checkoutSessionId, use));
    },
  });
  const credit = session?.storeCredit;
  if (!credit) return null;
  const money = (amount: number | string) => formatMoney(Number(amount), session.currency);
  const giftCardInBag = credit.refusal === "GIFT_CARD_IN_BAG";
  return {
    selected: credit.selected && !credit.refusal,
    disabled: change.isPending || credit.refusal !== null,
    busy: change.isPending,
    label: t("storeCredit.use"),
    balance: money(credit.available),
    note: giftCardInBag
      ? t("storeCredit.giftCardInBag")
      : applied > 0
        ? t("storeCredit.applied", { amount: money(applied), balance: money(credit.available) })
        : t("storeCredit.available"),
    error: change.isError ? getUserFacingErrorMessage(change.error, t("storeCredit.error"), t) : null,
    toggle: (use: boolean) => change.mutate(use),
  };
}
