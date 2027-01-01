"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";

import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import {
  amountPayableFrom,
  payableRoundingFrom,
  shippingDiscountAmount,
  useApplicablePromotions,
  storeCreditAppliedFrom,
  visibleGiftCards,
} from "@/features/promotions";
import { useHydrated } from "@/hooks/useHydrated";
import { useBagSeen } from "./useBagSeen";
import { useCartStore } from "@/stores/useCartStore";
import { getActiveCart } from "../api/cart.service";
import { applyServerCart } from "../api/applyServerCart";
import { markQuoteFailedIfUnpriced, runQueuedCart } from "../api/optimisticCart";
import { BAG_CHECK_FRESH_MS } from "../constants/bagFreshness";
import { PRICE_CHANGED } from "../constants/validationMessages";
import { cartCurrency } from "../utils/cartCurrency";
import { quotedCartTotal } from "../utils/insiderCartItem";
import { useBag } from "./useBag";
import { useCartMutations } from "./useCartMutations";

/**
 * The bag page: the drawer's bag plus the full money summary (shipping,
 * discount, gift cards, amount payable) and the validated checkout step.
 * Persisted cart state is browser-only, so the first render reports an empty
 * bag (matching the server) until the store has rehydrated.
 */
export function useBagPage() {
  const bag = useBag();
  const totals = useCartStore((s) => s.totals);
  const cartId = useCartStore((s) => s.cartId);
  const persistedLines = useCartStore((s) => s.lines);
  const persistedSubtotal = useCartStore((s) => s.subtotal());
  const persistedItemCount = useCartStore((s) => s.itemCount());
  const validation = useCartStore((s) => s.validation);
  const promotions = useCartStore((s) => s.promotions);
  const employeeCheckout = useCartStore((s) => s.employeeCheckout);
  const loyaltyRedemption = useCartStore((s) => s.loyaltyRedemption);
  const syncing = useCartStore((s) => s.syncing);
  const { validate } = useCartMutations();
  const router = useLocaleRouter();
  const mounted = useHydrated();

  // Check the bag when the page opens: an item that went out of stock shows
  // as "Not available right now", and one back in stock rejoins the bag.
  // QA-123: every server answer with a bag is already checked (reading the bag runs the same check
  // as POST /validate), so a bag the server answered moments ago (the page load's own read) is not
  // checked again; otherwise the page reads it, sharing a read already in flight. The second check
  // cost ~0.8 s of server time and, by re-stamping the quote, a second offers request.
  const checkedCartRef = useRef<string | null>(null);
  const openCheck = useMutation({
    mutationFn: (id: string) => getActiveCart(id),
    onSuccess: (cart) => {
      applyServerCart(cart);
    },
    // On failure the bag on screen stays; "Checkout" checks it again before going on. A bag
    // without totals says it could not be priced, with "Try again" (retryQuote).
    onError: () => markQuoteFailedIfUnpriced(),
  });
  const { mutate: checkOnOpen } = openCheck;
  useEffect(() => {
    if (!mounted || !cartId || checkedCartRef.current === cartId) return;
    checkedCartRef.current = cartId;
    const checkedAt = useCartStore.getState().checkedAt;
    if (checkedAt != null && Date.now() - checkedAt < BAG_CHECK_FRESH_MS) return;
    checkOnOpen(cartId);
  }, [mounted, cartId, checkOnOpen]);

  const lines = mounted ? persistedLines : [];
  /** The server quote's subtotal; null until a server cart priced these lines (UAE-G461). */
  const subtotal = mounted ? persistedSubtotal : null;
  const itemCount = mounted ? persistedItemCount : 0;

  const blockingErrors = validation?.isValid === false ? validation.errors : [];
  const priceChanged = Boolean(validation?.warnings?.some((w) => w.type === PRICE_CHANGED));
  const hasUnavailable = lines.some((line) => line.isSellable === false);

  const marketCurrency = useSelectedCatalogMarket()?.currencyCode;
  const currency = cartCurrency({
    totalsCurrency: totals?.currency ?? promotions?.context?.currencyCode,
    lines,
    marketCurrency,
  });

  const applicable = useApplicablePromotions();
  // No server quote for these lines (sync in flight, reload, failed sync): "updating", no amounts.
  const quotePending = lines.length > 0 && totals == null;
  const quoteFailed = useCartStore((s) => s.quoteFailed);
  /** "Try again" after a failed pricing: read the bag again, after any bag edits in flight. */
  const retryQuote = useCallback(() => {
    const id = useCartStore.getState().cartId;
    if (!id) return;
    useCartStore.getState().setQuoteFailed(false);
    void runQueuedCart(() => getActiveCart(id)).catch(() => markQuoteFailedIfUnpriced());
  }, []);
  useBagSeen();
  const quotedShip = Number(totals?.shipping ?? 0);
  const discount = totals?.discount ?? 0;
  const shipDiscount = shippingDiscountAmount(promotions);
  // The server's one free-delivery decision (UAE-G449). Delivery reads free only for a
  // free-delivery offer: a method's own threshold leaves other methods charging at checkout.
  const freeDelivery = applicable.data?.freeDelivery;
  const freeDeliveryUnlocked = freeDelivery?.state === "UNLOCKED" && freeDelivery.source === "PROMOTION";
  // The server's estimate of the standard delivery is part of the bag's total: shown as it is
  // (0 = free). Without one, delivery reads only as a quoted fee, a discount or free.
  const shippingEstimated = totals?.shippingEstimated === true;
  const shipping =
    !mounted || quotePending
      ? null
      : shippingEstimated
        ? quotedShip
        : quotedShip > 0
        ? quotedShip
        : shipDiscount > 0
          ? shipDiscount
          : freeDeliveryUnlocked
            ? 0
            : null;
  const giftCards = visibleGiftCards(promotions);
  const payable = amountPayableFrom(promotions, [
    totals?.amountPayable != null ? String(totals.amountPayable) : null,
  ]);
  const total =
    subtotal == null
      ? null
      : quotedCartTotal({
          merchandise: subtotal,
          quotedTotal: totals?.total,
          quotedShipping: totals?.shipping,
          shipping: quotedShip > 0 ? quotedShip : 0,
        });
  const extraShipping =
    totals && quotedShip > 0 && shipping != null ? Math.max(0, shipping - totals.shipping) : 0;
  const amountPayable =
    payable != null && extraShipping > 0 ? payable + extraShipping : payable;
  // The server's rounding of what is due. When the bag adds a delivery estimate on top of the
  // quote, the quote's rounding no longer applies: checkout shows the rounded amount then.
  const payableRounding =
    extraShipping > 0
      ? null
      : payableRoundingFrom(promotions, [
          totals?.payableRounding != null ? String(totals.payableRounding) : null,
        ]);

  /**
   * Guide: always re-validate before checkout, and block the button when the
   * cart comes back invalid rather than letting checkout fail later.
   */
  async function goToCheckout() {
    if (lines.some((line) => line.isSellable === false)) return;
    if (!cartId) {
      router.push("/checkout");
      return;
    }
    try {
      const cart = await validate.mutateAsync(cartId);
      if (cart.validation && cart.validation.isValid === false) return;
      router.push("/checkout");
    } catch {
      /* `useCartMutations` already surfaces the API error. */
    }
  }

  const validating = validate.isPending || openCheck.isPending;
  const checkoutDisabled = syncing || validating || blockingErrors.length > 0 || hasUnavailable;

  return {
    mounted,
    cartId,
    totals,
    lines,
    orderedLines: mounted ? bag.orderedLines : [],
    completedBundlePill: bag.completedBundlePill,
    bundlePill: bag.bundlePill,
    setLineQuantity: bag.setLineQuantity,
    removeLine: bag.removeLine,
    /**
     * False until the browser-kept bag is read: show loading then, never "empty". Also false while the
     * kept lines are in another language than the page (QA-115).
     */
    ready: mounted && (lines.length === 0 || bag.linesInPageLanguage),
    isEmpty: lines.length === 0,
    itemCount,
    subtotal,
    currency,
    promotions,
    offers: applicable.data?.offers ?? [],
    employeeCheckout,
    loyaltyRedemption,
    syncing,
    quotePending,
    /** No totals and nothing on its way: the pricing failed (show "Try again"). */
    quoteFailed: quotePending && quoteFailed && !syncing,
    retryQuote,
    discount,
    shipDiscount,
    shipping,
    /** `shipping` is the standard delivery estimate (in the total): "Standard delivery". */
    shippingEstimated,
    /** The standard delivery's own fee, before free delivery; null when not known. */
    deliveryListFee: shippingEstimated ? (totals?.shippingListFee ?? null) : null,
    giftCards,
    storeCredit: storeCreditAppliedFrom(promotions),
    total,
    amountPayable,
    payableRounding,
    blockingErrors,
    priceChanged,
    hasUnavailable,
    validating,
    checkoutDisabled,
    goToCheckout,
  };
}
