"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useCouponMutations } from "@/features/cart/hooks/useCouponMutations";
import { useMarketCurrency } from "@/features/markets/hooks/useMarketCurrency";
import { ApiClientError } from "@/lib/api/apiError";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { appliedCoupon, appliedPromotionView, isFixedAmountBxgy } from "../types/promotions";
import { couponErrorMessage } from "../utils/couponErrors";
import { betterOfferMessage } from "../utils/conflictNotes";
import { jointMaximumNote } from "../utils/appliedOffers";
import { couponLoginHref, peekPendingCoupon, takePendingCoupon } from "../utils/pendingCoupon";

/**
 * The promo-code field of the bag and checkout: apply / remove on the cart
 * quote, the code waiting for sign-in, and the shopper-facing error.
 */
export function useCouponForm() {
  const t = useShopCopy();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const promotions = useCartStore((s) => s.promotions);
  const totals = useCartStore((s) => s.totals);
  const marketCurrency = useMarketCurrency();
  const currency = promotions?.context?.currencyCode ?? totals?.currency ?? marketCurrency;
  const syncing = useCartStore((s) => s.syncing);
  // What is in the bag: a refused code may work, or an applied one stop working, when it changes.
  const bagKey = useCartStore((s) =>
    s.lines
      .map((line) => `${line.variantId}:${line.quantity}`)
      .sort()
      .join("|"),
  );
  const { apply, remove, cartId } = useCouponMutations();

  const [code, setCode] = useState("");
  /** The shopper-facing error and the bag it was about: a changed bag hides it (gap 79). */
  const [error, setError] = useState<{ text: string; bag: string } | null>(null);
  /** A code the bag refused (a minimum, a better offer): tried again once the bag changes (gap 14). */
  const [retry, setRetry] = useState<{ code: string; bag: string } | null>(null);
  /**
   * A code only signed-in shoppers can use, typed by a guest (C74): the bag says so and offers
   * sign-in, keeping the code; it is applied when they come back signed in.
   */
  const [signIn, setSignIn] = useState<{ code: string; href: string } | null>(null);
  const applied = appliedCoupon(promotions);
  const appliedCode = applied?.code ?? null;
  const fieldError = error && error.bag === bagKey ? error.text : null;
  const setFieldError = (text: string | null, bag = bagKey) => setError(text ? { text, bag } : null);

  function showRefusal(refusal: unknown, refused: string, bag = bagKey) {
    setFieldError(couponErrorMessage(refusal, currency), bag);
    setRetry(bagCanChange(refusal) ? { code: refused, bag } : null);
  }

  // An applied code the server dropped after the bag changed says so in the field, naming the
  // offer that won when the server does (gaps 15, 46), and is tried again on the next change.
  // Synced quotes only: during a sync the bag shows early lines on the old quote.
  const [seen, setSeen] = useState({ code: appliedCode, bag: bagKey });
  if (!syncing && (seen.code !== appliedCode || seen.bag !== bagKey)) {
    setSeen({ code: appliedCode, bag: bagKey });
    const dropped = seen.code && !appliedCode && seen.bag !== bagKey && bagKey ? seen.code : null;
    if (dropped) {
      const row = (promotions?.rejected ?? []).find(
        (item) => item.code?.trim().toUpperCase() === dropped.toUpperCase(),
      );
      setCode(dropped);
      setRetry({ code: dropped, bag: bagKey });
      setFieldError(betterOfferMessage(row, currency, t) ?? t("promotions.coupon.dropped", { code: dropped }));
    }
  }

  // The synced bag changed since a code was refused: try that code once more (gap 14).
  useEffect(() => {
    if (syncing || !retry || retry.bag === bagKey || !cartId || appliedCode || apply.isPending) return;
    const { code: again } = retry;
    const bag = bagKey;
    void apply
      .mutateAsync(again)
      .then(() => {
        setRetry(null);
        setCode((current) => (current.trim().toUpperCase() === again.toUpperCase() ? "" : current));
      })
      .catch((refusal: unknown) => showRefusal(refusal, again, bag));
    // Runs when the synced bag changes; the other values are read as they are then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bagKey, syncing]);

  useEffect(() => {
    if (!bootstrapped || !isAuthenticated || !cartId) return;
    if (!peekPendingCoupon()) return;
    const pending = takePendingCoupon();
    if (!pending) return;
    // The field shows the code being applied (mutation variables) meanwhile.
    void apply
      .mutateAsync(pending)
      .then(() => {
        setFieldError(null);
        setCode("");
      })
      .catch((refusal: unknown) => {
        // Keep the rejected code in the field so the shopper can fix it.
        setCode(pending);
        showRefusal(refusal, pending);
      });
    // Apply once after login; `apply` identity is not a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bootstrapped, isAuthenticated, cartId]);

  async function onApply(event?: FormEvent) {
    event?.preventDefault();
    const next = code.trim();
    if (!next || !cartId) return;
    setFieldError(null);
    setRetry(null);
    setSignIn(null);
    try {
      await apply.mutateAsync(next);
      setCode("");
    } catch (refusal) {
      if (refusal instanceof ApiClientError && refusal.code === "COUPON_REQUIRES_LOGIN") {
        setSignIn({ code: next, href: couponLoginHref(pathname || "/cart", next) });
        return;
      }
      showRefusal(refusal, next);
    }
  }

  async function onRemove() {
    if (!applied?.code) return;
    setFieldError(null);
    setRetry(null);
    try {
      await remove.mutateAsync(applied.code);
    } catch (refusal) {
      setFieldError(couponErrorMessage(refusal, currency));
    }
  }

  const appliedView = applied ? appliedPromotionView(applied, promotions, t) : null;

  return {
    cartId,
    currency,
    applied,
    appliedView,
    /** "Applied · AED 10" rather than "−AED 10" for a fixed-amount buy-X-get-Y. */
    appliedIsFixedBxgy: applied ? isFixedAmountBxgy(applied) : false,
    /** Why the code takes off less than it says (a joint maximum), or null. */
    cutNote: jointMaximumNote(promotions, applied?.code),
    /** What the input shows: the shopper's text, or the code being applied after sign-in. */
    value: apply.isPending && !code ? (apply.variables ?? "") : code,
    setCode: (next: string) => {
      setCode(next);
      if (error) setFieldError(null);
      setRetry(null);
      setSignIn(null);
    },
    /** The code needs sign-in: its name and the sign-in address that comes back and applies it. */
    signIn,
    code,
    fieldError,
    applying: apply.isPending,
    removing: remove.isPending,
    busy: apply.isPending || remove.isPending,
    onApply,
    onRemove,
  };
}

/**
 * A refusal the bag can change: a minimum not reached yet, or another offer saving more.
 * Unknown, expired, used-up or sign-in codes are not tried again.
 */
function bagCanChange(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false;
  const code = error.code ?? "";
  if (!code.startsWith("COUPON_NOT_APPLICABLE") && code !== "PROMOTION_CONFLICT") return false;
  return !code.endsWith("PAYMENT_METHOD_REQUIRED") && !code.endsWith("LOYALTY_TIER_MISMATCH");
}
