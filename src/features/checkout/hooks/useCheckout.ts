"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { trackCheckoutStarted } from "@/lib/analytics/siteEvents";
import { useQueryClient } from "@tanstack/react-query";
import {
  clearCartId,
  getStoredCartId,
  readGuestToken,
} from "@/features/cart/utils/guestToken";
import { hasStoredSession } from "@/lib/auth/token";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import { getActiveCart } from "@/features/cart/api/cart.service";
import { loyaltyRedemptionSignature } from "@/features/loyalty/types/loyalty";
import {
  appliedCouponCodes,
  giftCardSignature,
  storeCreditAppliedFrom,
  giftSelectionSignature,
  shippingDiscountAmount,
} from "@/features/promotions/types/promotions";
import { useCartStore, type CartLine } from "@/stores/useCartStore";
import { useOptionalMarket } from "@/providers/MarketProvider";
import {
  cancelCheckout,
  createCheckoutFromCart,
  getCheckoutSession,
  listDeliveryMethods,
  listPaymentMethods,
  openInlineForm,
  selectCheckoutMethods,
  selectDeliveryMethod,
  selectPaymentMethod,
  setCheckoutAddress,
  setCheckoutDestination,
  setCheckoutPlace,
  setCheckoutAnswers,
  setCheckoutMarketing,
  validateCheckout,
  type SetAddressDto,
} from "../api/checkout.service";
import {
  readEmployeeCheckout,
  staffDiscountPaymentBlocked,
} from "@/features/employeeBenefits/types/employeeCheckout";
import { adMeasurement } from "@/lib/analytics/adMeasurement";
import {
  isPaidStatus,
  orderOfCheckout,
  paidAfterAll,
  placeOrder,
} from "../api/orders.service";
import { answerLost, orderPlacedAnyway } from "../utils/lostAnswer";
import { paymentStartedFor } from "../utils/paymentStarted";
import {
  autoRetryDelay,
  cardFormIssue,
  INLINE_FORM_REQUEST_TIMEOUT_MS,
  reportCardFormEvent,
  requestFailureReason,
  retriesBySelf,
  setCardFormPickedAt,
  setCardFormReportCheckout,
  type CardFormEventOutcome,
  type CardFormIssue,
  type CardFormIssueReason,
  type RedirectProvider,
} from "../utils/cardFormIssue";
import type {
  CheckoutAddressSnapshot,
  CheckoutAnswers,
  CheckoutMarketingChannel,
  CheckoutPaymentRules,
  CheckoutSessionResponse,
  DeliveryMethodOption,
  OrderResponse,
  PaymentMethodOption,
} from "../types/checkout";
import {
  buildAddressSnapshot,
  type AddressFields,
  type AddressParts,
} from "../utils/addressSnapshot";
import { answersForSubmit } from "../utils/checkoutQuestions";
import { canOrderWithoutSavingTicks, marketingChoice } from "../utils/marketingChoice";
import { ApiClientError } from "@/lib/api/apiError";
import {
  checkoutErrorMessage,
  checkoutIssueMessage,
} from "../utils/checkoutIssues";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  clearCheckoutSessionId,
  getStoredCheckoutSessionId,
  resetPayAttempt,
  storeCheckoutSessionId,
  storeOrderId,
  storeOrderNumber,
  storePaymentMethodId,
  storePaymentProviderCode,
  storeZonePaymentMethodId,
} from "../utils/checkoutSession";
import {
  isPaymobCardMethod,
  isStripePaymentMethod,
  pickDefaultPaymentMethod,
  usesHostedRedirect,
  usesInlineCardForm,
} from "../utils/methodLabels";
import { codBlockKey } from "../utils/codBlock";
import { hiddenByRule, paymentRulesKey } from "../utils/paymentRules";
import {
  checkoutLineSignature,
  checkoutSignatureChanged,
  promotionCheckoutSignature,
} from "../utils/promotionCheckoutSignature";
import {
  PaymentGatewayError,
  PaymentRejectedError,
  startPayment,
  type InlinePaymentSession,
  type PreparedInlinePayment,
} from "../utils/startPayment";
import {
  isTabbyPaymentMethod,
  tabbyLang,
  tabbyStartFailureMessage,
} from "../utils/tabby";
import {
  isTamaraPaymentMethod,
  tamaraStartFailureMessage,
} from "../utils/tamara";
import {
  clearDeclinedPayments,
  offeredPaymentMethods,
  returnToCheckout,
} from "../utils/returnToCheckout";
import { onPaymobTriesUsed } from "../utils/paymobThreeDs";
import { checkoutHref } from "../utils/checkoutLocale";
import { warmUpPaymob } from "../utils/paymobPixel";
import {
  cardFormBlocksOrder,
  flagInlineCardIncomplete,
  inlineCardFormStatus,
  inlineCardIncomplete,
  setCheckoutUpdating,
  stripeServerUpdate,
} from "../utils/inlineCardState";
import { describeOrderChanges, type OrderChanges } from "../utils/orderChanges";
import {
  lockBag,
  PAYMENT_ANSWER_LIMIT_MS,
  unlockBag,
  useBagLockScope,
} from "@/features/cart/utils/bagLock";
import { PICKUP_POINT_ID } from "../utils/pickupPointId";
import {
  deliveryPricingKey,
  withSelectedDeliveryFee,
} from "../utils/deliveryPricing";
import { storeTrackingProof } from "@/features/tracking/utils/trackingProof";
import { useAdInitiateCheckout } from "@/lib/analytics/useAdEvents";
import { checkoutEventDetails, reportCheckoutStep } from "../utils/checkoutStepEvents";

/** Placement refused because the order changed while checking out (QA-048). */
/** The chosen payment method may no longer be usable: refused when saved, or when the order is placed. */
const PAYMENT_REFUSED_CODES: ReadonlySet<string> = new Set([
  "CHECKOUT_PAYMENT_METHOD_UNAVAILABLE",
  "STOREFRONT_CHECKOUT_VALIDATION_FAILED",
]);
const ORDER_CHANGED_CODES: ReadonlySet<string> = new Set([
  "PRICING_CHANGED",
  "REDEMPTION_EXPIRED",
  "STORE_CREDIT_CHANGED",
  "CHECKOUT_CART_UNAVAILABLE",
]);

/**
 * Statuses a session can't come back from. The live backend reports usable
 * sessions as `VALID`, not the `ACTIVE` the guide documents — so match terminal
 * states instead of requiring a live one (requiring `ACTIVE`, as the reference
 * does, throws the session away and rebuilds it on every page load).
 */
const TERMINAL_SESSION_STATUSES = new Set([
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
]);

export type CheckoutStatus =
  "idle" | "loading" | "ready" | "submitting" | "error";

/**
 * How a submit was started. `walletConfirmed`: the shopper already confirmed the payment in
 * Apple Pay / Google Pay (Stripe), which brings its own card, so the card form's checks do not
 * apply, and the wallet pays the placed order itself (Azure dev 2026-12-14).
 */
export type CheckoutSubmitOptions = { walletConfirmed?: boolean };

export type CheckoutSubmitValues = {
  email: string;
  shipping: AddressFields;
  /** The country's address-format parts typed for delivery (UAE-G827), joined into its lines. */
  shippingParts?: AddressParts | null;
  billingSameAsShipping: boolean;
  billing?: AddressFields;
  /** The same parts for the bill-to address. */
  billingParts?: AddressParts | null;
  /** Answers to the market's checkout questions, by question key. */
  answers?: CheckoutAnswers;
  /** The marketing boxes ticked, by channel. */
  marketing?: readonly CheckoutMarketingChannel[];
};

function commerceSignature(lines: CartLine[]): string {
  const state = useCartStore.getState();
  return promotionCheckoutSignature({
    lines,
    couponCode: appliedCouponCodes(state.promotions).join(","),
    merchandiseDiscount: state.totals?.discount ?? 0,
    shippingDiscount: shippingDiscountAmount(state.promotions),
    giftCards: giftCardSignature(state.promotions),
    storeCredit: storeCreditAppliedFrom(state.promotions),
    loyalty: loyaltyRedemptionSignature(state.loyaltyRedemption),
    gifts: giftSelectionSignature(state.promotions),
  });
}

/** Whether a session was built from exactly this bag; `null` when it can't be told. */
function sessionMatchesCart(
  session: CheckoutSessionResponse,
  lines: CartLine[],
): boolean | null {
  const items = session.items ?? [];
  if (items.some((i) => !i.cartItemId)) return null;
  const sessionSig = items
    .map(
      (i) => `${i.cartItemId}:${Number.parseInt(i.quantity ?? "0", 10) || 0}`,
    )
    .sort()
    .join("|");
  return sessionSig === checkoutLineSignature(lines);
}

/**
 * The session for a changed bag. Resuming the live session (`from-cart`) re-reads the bag: its
 * lines, prices, offers and totals are rebuilt from the cart, and its address and chosen delivery
 * and payment are kept (tester 2026-12-12: an add on checkout cancelled the session and made a new
 * one, so every list and the card form loaded again, ~5 s with the old total showing). Only when
 * the resumed session still does not match the bag, or cannot be resumed, is it cancelled and a
 * new one made.
 */
async function rebuildSession(
  cartId: string,
  stale: CheckoutSessionResponse | null,
  lines?: CartLine[],
): Promise<CheckoutSessionResponse> {
  if (stale && lines) {
    const refreshed = await createCheckoutFromCart({ cartId }).catch(
      () => null,
    );
    if (
      refreshed &&
      refreshed.checkoutSessionId === stale.checkoutSessionId &&
      !TERMINAL_SESSION_STATUSES.has(refreshed.status) &&
      sessionMatchesCart(refreshed, lines) !== false
    ) {
      return refreshed;
    }
  }
  if (stale) {
    try {
      await cancelCheckout(
        stale.checkoutSessionId,
        "Bag changed during checkout",
      );
    } catch {
      // Already expired/cancelled — nothing to release.
    }
  }
  clearCheckoutSessionId();
  return createCheckoutFromCart({ cartId });
}

/** The same session read back (BUG-015); null when it is gone or no longer this cart's. */
async function rereadSession(
  checkoutSessionId: string,
  cartId: string,
): Promise<CheckoutSessionResponse | null> {
  const session = await getCheckoutSession(checkoutSessionId).catch(() => null);
  if (
    !session ||
    session.cartId !== cartId ||
    TERMINAL_SESSION_STATUSES.has(session.status)
  )
    return null;
  return session;
}

const QUOTED_MONEY_KEYS = [
  "subtotal",
  "discount",
  "shipping",
  "total",
  "amountPayable",
] as const;

/**
 * BUG-015: the money the server re-quoted at placement (PRICING_CHANGED's `context.current`:
 * subtotal, discount, shipping, total, amount to pay) is what the "Your order has changed" step
 * compares against; the session's own figures fill in anything it does not say.
 */
function quotedMoney(
  error: ApiClientError,
): Partial<Record<(typeof QUOTED_MONEY_KEYS)[number], string>> | null {
  if (error.code !== "PRICING_CHANGED") return null;
  const current = error.context?.current;
  if (!current || typeof current !== "object") return null;
  const said = current as Record<string, unknown>;
  const money: Partial<Record<(typeof QUOTED_MONEY_KEYS)[number], string>> = {};
  for (const key of QUOTED_MONEY_KEYS) {
    const value = said[key];
    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value))
    )
      money[key] = value;
  }
  return Object.keys(money).length > 0 ? money : null;
}

function withQuotedMoney(
  quote: CheckoutSessionResponse,
  error: ApiClientError,
): CheckoutSessionResponse {
  const money = quotedMoney(error);
  if (!money) return quote;
  return { ...quote, totalsEstimate: { ...quote.totalsEstimate, ...money } };
}

async function resolveSession(
  cartId: string,
  lines: CartLine[],
): Promise<CheckoutSessionResponse> {
  const storedId = getStoredCheckoutSessionId();
  if (storedId) {
    try {
      const existing = await getCheckoutSession(storedId);
      const live =
        existing.cartId === cartId &&
        !TERMINAL_SESSION_STATUSES.has(existing.status);
      if (live && sessionMatchesCart(existing, lines) !== false)
        return existing;
      if (live) return rebuildSession(cartId, existing, lines);
    } catch {
      // Stale id — fall through and start fresh.
    }
    clearCheckoutSessionId();
  }

  const created = await createCheckoutFromCart({ cartId });
  // A session resumed from another tab may predate a bag change made since.
  return sessionMatchesCart(created, lines) === false
    ? rebuildSession(cartId, created, lines)
    : created;
}

/**
 * The session for this cart as the server has it, asked for before the bag read
 * answers (QA-123): the stored session when it is still this cart's, else
 * `from-cart` (which resumes the cart's active session or makes one). Nothing is
 * cancelled here: whether the session matches the bag is decided once the bag is
 * known (`settleEarlySession`).
 */
async function openSessionEarly(
  cartId: string,
): Promise<CheckoutSessionResponse> {
  const storedId = getStoredCheckoutSessionId();
  if (storedId) {
    const existing = await getCheckoutSession(storedId).catch(() => null);
    if (
      existing &&
      existing.cartId === cartId &&
      !TERMINAL_SESSION_STATUSES.has(existing.status)
    ) {
      return existing;
    }
  }
  return createCheckoutFromCart({ cartId });
}

/** An early session, checked against the bag the server answered with. */
async function settleEarlySession(
  cartId: string,
  lines: CartLine[],
  early: Promise<CheckoutSessionResponse>,
): Promise<CheckoutSessionResponse> {
  const session = await early.catch(() => null);
  // Refused (a held bag, a cart that is not this visitor's) or gone: the usual way.
  if (
    !session ||
    session.cartId !== cartId ||
    TERMINAL_SESSION_STATUSES.has(session.status)
  ) {
    return resolveSession(cartId, lines);
  }
  return sessionMatchesCart(session, lines) === false
    ? rebuildSession(cartId, session, lines)
    : session;
}

/**
 * Which bag the checkout is for: the market and its cart. Each market keeps its own
 * cart, so a market switch is a different checkout, not a change to this one.
 */
export function checkoutScopeKey(
  zoneCode: string | null | undefined,
  cartId: string | null | undefined,
): string | null {
  if (!cartId) return null;
  return `${(zoneCode ?? "").trim()}|${cartId}`;
}

/**
 * `destination`: for a market that delivers to several countries (UAE-G825), the country the
 * shopper chose (null: none yet). `destinationRequired`: the market is such a market; its delivery
 * and payment methods are listed only once the session is for the chosen country.
 * `resumingBag`: the shopper's bag is being taken back from an unpaid order; nothing starts before.
 */
export function useCheckout({
  destination = null,
  destinationRequired = false,
  resumingBag = false,
}: {
  destination?: string | null;
  destinationRequired?: boolean;
  resumingBag?: boolean;
} = {}) {
  const copy = useShopCopy();
  const cartId = useCartStore((s) => s.cartId);
  const lines = useCartStore((s) => s.lines);
  /** True while the bag is being reloaded (market switch): its id and lines are in flux. */
  const cartSyncing = useCartStore((s) => s.syncing);
  /** An unpaid order holds the bag: checkout waits for useResumeHeldBag. */
  const bagHeld = useCartStore((s) => s.pendingPayment !== null) || resumingBag;
  const resumingRef = useRef(resumingBag);
  useEffect(() => {
    resumingRef.current = resumingBag;
  }, [resumingBag]);
  const zoneCode = useOptionalMarket()?.catalogContext?.zoneCode ?? null;
  const scopeKey = checkoutScopeKey(zoneCode, cartId);
  const marketConfirmed = useUiStore((s) => s.marketResolution === "confirmed");
  const authBootstrapped = useAuthStore((s) => s.bootstrapped);
  const signedIn = useAuthStore((s) => s.user !== null);
  const couponCode = useCartStore((s) => appliedCouponCodes(s.promotions).join(","));
  const discountTotal = useCartStore((s) => s.totals?.discount ?? 0);
  const shippingDiscount = useCartStore((s) =>
    shippingDiscountAmount(s.promotions),
  );
  const giftCardsSig = useCartStore((s) => giftCardSignature(s.promotions));
  const storeCreditUsed = useCartStore((s) =>
    storeCreditAppliedFrom(s.promotions),
  );
  // A gift chosen on checkout rebuilds the session too, so its line shows without a reload.
  const giftsSig = useCartStore((s) => giftSelectionSignature(s.promotions));
  const loyaltySig = useCartStore((s) =>
    loyaltyRedemptionSignature(s.loyaltyRedemption),
  );
  const clearCart = useCartStore((s) => s.clear);
  const setCartId = useCartStore((s) => s.setCartId);
  const setCartFromApi = useCartStore((s) => s.setCartFromApi);
  const queryClient = useQueryClient();

  const [session, setSession] = useState<CheckoutSessionResponse | null>(null);
  /** The marketing ticks the server may keep from this page (see canOrderWithoutSavingTicks). */
  const sentTicksRef = useRef<ReadonlySet<CheckoutMarketingChannel>>(new Set());
  const [deliveryMethods, setDeliveryMethods] = useState<
    DeliveryMethodOption[]
  >([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>(
    [],
  );
  const [inlinePayment, setInlinePayment] =
    useState<InlinePaymentSession | null>(null);
  // The card form could not be opened (the backend answered ready:false or the call failed):
  // the shopper sees that and can try again, instead of "Loading…" forever (Azure dev, QA-2).
  const [inlineFormAttempt, setInlineFormAttempt] = useState(0);
  // Which attempt failed (session, provider, total, attempt) and why: a new attempt is not failed yet.
  const [inlineFormIssue, setInlineFormIssue] = useState<{
    key: string;
    issue: CardFormIssue;
  } | null>(null);
  const preparedRef = useRef<PreparedInlinePayment | null>(null);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string | null>(
    null,
  );
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );
  const [status, setStatus] = useState<CheckoutStatus>("loading");
  /** The session is being brought up to date with a changed bag (same session, new lines/totals). */
  const [refreshing, setRefreshing] = useState(false);
  // Read by submit, which must never place an order for the old total (any brand's Pay button).
  const updatingRef = useRef(false);
  useEffect(() => {
    updatingRef.current = cartSyncing || refreshing;
  }, [cartSyncing, refreshing]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderChanges, setOrderChanges] = useState<OrderChanges | null>(null);
  /** The details last submitted, reused when the shopper accepts the changed order. */
  const lastSubmitRef = useRef<CheckoutSubmitValues | null>(null);

  const initCartRef = useRef<string | null>(null);
  /** The session asked for while the bag was still being read, by checkout scope (QA-123). */
  const earlyRef = useRef<{
    scopeKey: string;
    session: Promise<CheckoutSessionResponse>;
  } | null>(null);
  const methodsSessionRef = useRef<string | null>(null);
  /** BUG-009: the methods key + session pricing the delivery list was last read for. */
  const deliveryPricedRef = useRef<string | null>(null);
  const paymentListedRef = useRef<string | null>(null);
  /** The bag signature the current session was built from. */
  const sessionSigRef = useRef<string | null>(null);
  /** Shopper's choices, re-applied when a session is rebuilt. */
  const deliveryChoiceRef = useRef<string | null>(null);
  /** The point chosen for it, sent again when the bag's change makes a new session. */
  const pickupPointRef = useRef<string | null>(null);
  const paymentChoiceRef = useRef<string | null>(null);
  /** The chosen method itself: named when a rule takes it away, chosen again when it comes back. */
  const paymentPickRef = useRef<PaymentMethodOption | null>(null);
  /** The chosen method a rule has hidden: nothing is chosen in its place, the shopper is told. */
  const [hiddenPick, setHiddenPick] = useState<PaymentMethodOption | null>(null);
  const paymentRulesRef = useRef<CheckoutPaymentRules | null>(null);
  useEffect(() => {
    paymentRulesRef.current = session?.paymentRules ?? null;
  }, [session?.paymentRules]);
  /** The region or city on its way to the server: the order's own address goes after it. */
  const placeSendRef = useRef<Promise<void> | null>(null);
  const submittingRef = useRef(false);
  /** The shopper left checkout: work still running for them stops at the next step. */
  const pageLeftRef = useRef(false);
  const placedOrderIdRef = useRef<string | null>(null);
  /** The payment method that order was placed with (a declined card, say). */
  const placedMethodRef = useRef<string | null>(null);
  /** The checkout whose "place order" got no answer, and what was sent with it (642). */
  const unansweredRef = useRef<{
    checkoutSessionId: string;
    submitted: string;
  } | null>(null);

  const adopt = useCallback((next: CheckoutSessionResponse) => {
    storeCheckoutSessionId(next.checkoutSessionId);
    setSession(next);
  }, []);

  const adoptSession = useCallback(
    async (next: CheckoutSessionResponse) => {
      adopt(next);
      if (cartId) {
        try {
          setCartFromApi(await getActiveCart(cartId));
        } catch {
          // Session already has the tender.
        }
      }
      sessionSigRef.current = commerceSignature(useCartStore.getState().lines);
    },
    [adopt, cartId, setCartFromApi],
  );

  const start = useCallback(
    async (id: string, currentLines: CartLine[]) => {
      // The session asked for early is used once, and only for this market's cart.
      const early = earlyRef.current;
      earlyRef.current = null;
      const earlySession =
        early && early.scopeKey === checkoutScopeKey(zoneCode, id)
          ? early.session
          : null;
      const open = async () => {
        try {
          return earlySession
            ? await settleEarlySession(id, currentLines, earlySession)
            : await resolveSession(id, currentLines);
        } catch (e) {
          // An unpaid order held the bag when we asked. useResumeHeldBag gets it back: still held →
          // checkout starts when it is; already back → ask again, once.
          if (
            !(e instanceof ApiClientError) ||
            e.code !== "BAG_AWAITING_PAYMENT"
          )
            throw e;
          const cart = await getActiveCart(id);
          setCartFromApi(cart);
          if (!cart.pendingPayment) return resolveSession(id, currentLines);
          if (!resumingRef.current) throw e;
          return null;
        }
      };
      try {
        const next = await open();
        if (!next) {
          initCartRef.current = null;
          return;
        }
        sessionSigRef.current = commerceSignature(currentLines);
        adopt(next);
      } catch (e) {
        setErrorMsg(checkoutErrorMessage(e, copy("checkout.err.start")));
        setStatus("error");
      }
    },
    [adopt, copy, setCartFromApi, zoneCode],
  );

  // QA-123: a guest's checkout asks for its session while the bag is still being read
  // (the bag read and the session were one after the other: ~0.5 s on a new checkout).
  // The cart id is the one saved for this market; the lines are the ones kept from the
  // last visit. `start` checks the answer against the bag the server returns. A signed-in
  // shopper's bag may first be merged with the guest bag, so it waits for the read.
  useEffect(() => {
    if (
      cartId ||
      cartSyncing ||
      bagHeld ||
      !zoneCode ||
      !marketConfirmed ||
      !authBootstrapped
    )
      return;
    if (signedIn || hasStoredSession() || !readGuestToken()) return;
    if (lines.length === 0 || lines.some((line) => line.isSellable === false))
      return;
    const storedCartId = getStoredCartId();
    const key = checkoutScopeKey(zoneCode, storedCartId);
    if (!storedCartId || !key || earlyRef.current?.scopeKey === key) return;
    const session = openSessionEarly(storedCartId);
    // Its failure is handled when it is used (the usual way is taken then).
    session.catch(() => undefined);
    earlyRef.current = { scopeKey: key, session };
  }, [
    authBootstrapped,
    bagHeld,
    cartId,
    cartSyncing,
    lines,
    marketConfirmed,
    signedIn,
    zoneCode,
  ]);

  // Market or cart changed (market switch on this page): the current session belongs
  // to the other market's bag. Drop it here (it stays on the server and resumes when
  // the shopper switches back) and start over for the new bag.
  const scopeRef = useRef<string | null>(null);
  useEffect(() => {
    if (cartSyncing || !scopeKey) return;
    const previous = scopeRef.current;
    scopeRef.current = scopeKey;
    if (previous === null || previous === scopeKey) return;
    clearCheckoutSessionId();
    initCartRef.current = null;
    earlyRef.current = null;
    methodsSessionRef.current = null;
    sessionSigRef.current = null;
    preparedRef.current = null;
    setSession(null);
    setDeliveryMethods([]);
    setPaymentMethods([]);
    setInlinePayment(null);
    setSelectedDeliveryId(null);
    setSelectedPaymentId(null);
    paymentPickRef.current = null;
    setHiddenPick(null);
    setErrorMsg(null);
    setStatus("loading");
  }, [cartSyncing, scopeKey]);

  // C.1 — create or resume the session, once per market + cart. Waits while the bag
  // is switching markets, and an empty bag has nothing to check out.
  useEffect(() => {
    if (cartSyncing || bagHeld || !cartId || !scopeKey || lines.length === 0)
      return;
    if (lines.some((line) => line.isSellable === false)) return;
    if (scopeRef.current !== scopeKey) return;
    if (initCartRef.current === scopeKey) return;
    initCartRef.current = scopeKey;
    void start(cartId, lines);
  }, [bagHeld, cartId, cartSyncing, lines, scopeKey, start]);

  // Bag changed after the session was built (an add-on, a quantity change in
  // another tab…). Rebuild it so the placed order matches what's on screen.
  useEffect(() => {
    if (cartSyncing || !cartId || !session || sessionSigRef.current === null)
      return;
    // A session of another cart (market switch in progress) is replaced above, not rebuilt.
    if (session.cartId !== cartId || scopeRef.current !== scopeKey) return;
    if (lines.length === 0) return;
    const sig = promotionCheckoutSignature({
      lines,
      couponCode,
      merchandiseDiscount: discountTotal,
      shippingDiscount,
      giftCards: giftCardsSig,
      storeCredit: storeCreditUsed,
      loyalty: loyaltySig,
      gifts: giftsSig,
    });
    if (!checkoutSignatureChanged(sessionSigRef.current, sig)) return;
    sessionSigRef.current = sig;
    const stale = session;
    const changedLines = lines;
    setRefreshing(true);
    void (async () => {
      try {
        const next = await rebuildSession(cartId, stale, changedLines);
        // A new session (the live one could not be refreshed) lists its methods again.
        if (next.checkoutSessionId !== stale.checkoutSessionId)
          setStatus("loading");
        adopt(next);
      } catch (e) {
        setErrorMsg(checkoutErrorMessage(e));
      } finally {
        setRefreshing(false);
      }
    })();
  }, [
    cartId,
    cartSyncing,
    scopeKey,
    lines,
    couponCode,
    discountTotal,
    shippingDiscount,
    giftCardsSig,
    storeCreditUsed,
    loyaltySig,
    giftsSig,
    session,
    adopt,
  ]);

  // C.2 + C.3 — load both method lists; keep the shopper's choice, else the default.
  const sessionId = session?.checkoutSessionId ?? null;
  const sessionCountry =
    session?.context?.countryCode?.trim().toUpperCase() ?? "";
  // The methods depend on the session's country: listed again when it changes (UAE-G825).
  const methodsKey = sessionId ? `${sessionId}|${sessionCountry}` : null;
  // A market that delivers to several countries waits for the shopper's country.
  const awaitingDestination =
    destinationRequired && (!destination || destination !== sessionCountry);

  // The chosen country goes on the session at once: its methods, tax and duties follow it.
  const destinationSentRef = useRef<string | null>(null);
  useEffect(() => {
    if (!sessionId || !destination || destination === sessionCountry) return;
    const key = `${sessionId}|${destination}`;
    if (destinationSentRef.current === key) return;
    destinationSentRef.current = key;
    setStatus("loading");
    void setCheckoutDestination(sessionId, destination)
      .then((next) => adopt(next))
      .catch((e) => {
        destinationSentRef.current = null;
        setErrorMsg(checkoutErrorMessage(e, copy("checkout.err.options")));
        setStatus("ready");
      });
  }, [sessionId, destination, sessionCountry, adopt, copy]);

  // Our own checkout-start event, once per session (it is how an abandoned checkout is found).
  useEffect(() => {
    if (sessionId) trackCheckoutStarted(sessionId, session?.cartId ?? cartId);
  }, [sessionId, session?.cartId, cartId]);
  useAdInitiateCheckout(
    session
      ? {
          id: session.checkoutSessionId,
          items: session.items ?? [],
          total: session.totalsEstimate?.total,
          currency: session.currency,
          coupons: checkoutEventDetails(session).coupons,
        }
      : null,
  );

  /**
   * Which of the offered methods is chosen: the shopper's choice while it is offered, otherwise the
   * default. A choice taken away by a rule is not replaced silently: null, until it is offered again
   * or the shopper chooses.
   */
  const settlePayment = useCallback(
    (offered: PaymentMethodOption[], rules: CheckoutPaymentRules | null | undefined) => {
      const chosen = paymentPickRef.current;
      const kept = offered.find(
        (p) => p.zonePaymentMethodId === chosen?.zonePaymentMethodId,
      );
      const gone = !kept && hiddenByRule(chosen, rules) ? chosen : null;
      const pick = kept ?? (gone ? null : (pickDefaultPaymentMethod(offered) ?? null));
      setHiddenPick(gone);
      if (!gone) paymentPickRef.current = pick;
      paymentChoiceRef.current = pick?.zonePaymentMethodId ?? null;
      setSelectedPaymentId(pick?.zonePaymentMethodId ?? null);
      if (pick) {
        storeZonePaymentMethodId(pick.zonePaymentMethodId);
        storePaymentMethodId(pick.paymentMethodId);
        storePaymentProviderCode(pick.providerCode ?? "");
      }
      return pick;
    },
    [],
  );

  useEffect(() => {
    if (!sessionId || !methodsKey) return;
    // Nothing to list until the session is for the shopper's country: no "no shipping" message
    // either (the status below reads as ready while no country is chosen).
    if (awaitingDestination) return;
    if (methodsSessionRef.current === methodsKey) return;
    const previousCountry = methodsSessionRef.current?.split("|")[1] ?? null;
    methodsSessionRef.current = methodsKey;
    // Another country: the previous country's methods and messages no longer apply.
    if (previousCountry !== null && previousCountry !== sessionCountry) {
      setDeliveryMethods([]);
      setPaymentMethods([]);
      setSelectedDeliveryId(null);
      setSelectedPaymentId(null);
      deliveryChoiceRef.current = null;
      pickupPointRef.current = null;
      setErrorMsg(null);
    }

    void (async () => {
      try {
        const [delivery, payment] = await Promise.all([
          listDeliveryMethods(sessionId),
          listPaymentMethods(sessionId),
        ]);
        setDeliveryMethods(delivery);
        // A bag Tabby or Tamara declined is not offered that provider again (Tabby QA, Nov 2026).
        setPaymentMethods(
          offeredPaymentMethods(payment, useCartStore.getState().cartId),
        );

        const deliveryPick =
          delivery.find(
            (d) => d.zoneDeliveryMethodId === deliveryChoiceRef.current,
          ) ??
          delivery.find((d) => d.isDefault) ??
          delivery[0];
        if (deliveryPick) {
          deliveryChoiceRef.current = deliveryPick.zoneDeliveryMethodId;
          setSelectedDeliveryId(deliveryPick.zoneDeliveryMethodId);
        }
        // No delivery method: the delivery section says so in place, with a next step
        // (CheckoutNoOptions, UAE-G824), not a toast over the header.

        const paymentPick = settlePayment(payment, paymentRulesRef.current);
        // Both choices in one request (QA-123): the server rebuilds the totals and offers once,
        // where one request after the other rebuilt them twice before the card form could load.
        if (deliveryPick || paymentPick) {
          try {
            const methods = {
              deliveryMethodId: deliveryPick?.deliveryMethodId,
              paymentMethodId: paymentPick?.paymentMethodId,
            };
            const pickupPointId = deliveryPick?.needsPickupPoint
              ? pickupPointRef.current
              : null;
            const chosen = await selectCheckoutMethods(sessionId, {
              ...methods,
              ...(pickupPointId ? { pickupPointId } : {}),
            }).catch((e: unknown) => {
              // The point filled up meanwhile: the methods still stand, and the shopper chooses another point.
              if (!pickupPointId) throw e;
              pickupPointRef.current = null;
              return selectCheckoutMethods(sessionId, methods);
            });
            pickupPointRef.current =
              chosen.selectedDeliveryMethod?.pickupPoint?.id ?? null;
            setSession(chosen);
          } catch {
            // Re-asserted on submit.
          }
        }
      } catch (e) {
        setErrorMsg(checkoutErrorMessage(e, copy("checkout.err.options")));
      } finally {
        setStatus("ready");
      }
    })();
  }, [
    sessionId,
    methodsKey,
    sessionCountry,
    awaitingDestination,
    destination,
    copy,
    settlePayment,
  ]);

  // BUG-009: the bag crossed the free-delivery threshold (or a coupon took it away) on the same
  // session: the delivery list is read again so its prices match the summary. The shopper's choice
  // stays; the first read above sets the starting point, so the first load asks once.
  const deliveryPricing = deliveryPricingKey(session);
  const updatingNow = cartSyncing || refreshing;
  useEffect(() => {
    if (!sessionId || !methodsKey || deliveryPricing === null) return;
    if (status !== "ready" || updatingNow) return;
    if (methodsSessionRef.current !== methodsKey) return;
    const key = `${methodsKey}#${deliveryPricing}`;
    const previous = deliveryPricedRef.current;
    deliveryPricedRef.current = key;
    if (
      previous === null ||
      !previous.startsWith(`${methodsKey}#`) ||
      previous === key
    )
      return;
    void listDeliveryMethods(sessionId)
      .then((delivery) => {
        // A later change (or another session) has its own read.
        if (deliveryPricedRef.current === key) setDeliveryMethods(delivery);
      })
      .catch(() => {
        // The list keeps its last prices; the chosen method shows the session's fee below.
      });
  }, [sessionId, methodsKey, deliveryPricing, status, updatingNow]);
  /**
   * Reads the payment methods again for the bag as it is now. The shopper's choice stays while it
   * is still offered (see `settlePayment`). `rules`: the session's, as just read. Answers whether a
   * rule hides the shopper's choice.
   */
  const refreshPaymentMethods = useCallback(async (
    id: string,
    rules: CheckoutPaymentRules | null | undefined,
  ): Promise<boolean> => {
    const offered = offeredPaymentMethods(
      await listPaymentMethods(id),
      useCartStore.getState().cartId,
    );
    // Another session took over meanwhile: it reads its own list.
    if (methodsSessionRef.current?.split("|")[0] !== id) return false;
    setPaymentMethods(offered);
    const before = paymentChoiceRef.current;
    const pick = settlePayment(offered, rules);
    if (!pick) return hiddenByRule(paymentPickRef.current, rules);
    if (pick.zonePaymentMethodId === before) return false;
    const saved = await selectPaymentMethod(id, pick.paymentMethodId);
    setSession((now) => (now?.checkoutSessionId === id ? saved : now));
    return false;
  }, [settlePayment]);

  /**
   * Tells the server where the order goes while the form is being filled in, for a market whose rules
   * hide methods by region or city. False: it did not arrive (Place order sends the address anyway).
   */
  const sendPlace = useCallback(
    async (place: Partial<CheckoutAddressSnapshot>): Promise<boolean> => {
      if (!sessionId || submittingRef.current || placedOrderIdRef.current) return false;
      // One after the other, so the server ends with the last one.
      const before = placeSendRef.current;
      let arrived = false;
      const send = (async () => {
        await before;
        if (submittingRef.current || placedOrderIdRef.current) return;
        try {
          const next = await setCheckoutPlace(sessionId, place);
          arrived = true;
          setSession((now) => (now?.checkoutSessionId === sessionId ? next : now));
        } catch {
          // The rules are checked again with the order's address.
        }
      })();
      placeSendRef.current = send;
      await send;
      if (placeSendRef.current === send) placeSendRef.current = null;
      return arrived;
    },
    [sessionId],
  );

  // The bag gained or lost a product without cash on delivery, the amount to pay moved past a
  // method's limits, or a rule now hides or gives back a method, on the same session: the list is read again, so it never offers a method the
  // order would be refused with.
  const paymentOffer = session
    ? `${session.totalsEstimate?.amountPayable ?? session.totalsEstimate?.total ?? ""}|${codBlockKey(session.codBlock)}|${paymentRulesKey(session.paymentRules)}`
    : null;
  useEffect(() => {
    if (!sessionId || !methodsKey || paymentOffer === null) return;
    if (status !== "ready" || updatingNow || placedOrderIdRef.current) return;
    if (methodsSessionRef.current !== methodsKey) return;
    const key = `${methodsKey}#${paymentOffer}`;
    const previous = paymentListedRef.current;
    paymentListedRef.current = key;
    if (previous === null || !previous.startsWith(`${methodsKey}#`) || previous === key) return;
    void refreshPaymentMethods(sessionId, paymentRulesRef.current).catch(() => {
      // The list stays; the server checks the method again when the order is placed.
    });
  }, [
    sessionId,
    methodsKey,
    paymentOffer,
    status,
    updatingNow,
    refreshPaymentMethods,
  ]);

  const pricedDeliveryMethods = useMemo(
    () =>
      withSelectedDeliveryFee(deliveryMethods, session?.selectedDeliveryMethod),
    [deliveryMethods, session?.selectedDeliveryMethod],
  );

  useEffect(() => {
    const selected = paymentMethods.find(
      (method) => method.zonePaymentMethodId === selectedPaymentId,
    );
    const provider = selected?.providerCode?.toLowerCase() ?? "";
    if (
      !preparedRef.current ||
      !provider ||
      preparedRef.current.provider === provider
    )
      return;
    preparedRef.current = null;
    setInlinePayment(null);
  }, [paymentMethods, selectedPaymentId]);

  // A Paymob card is offered: its script and connections start now, while the address is filled in,
  // not when the card form mounts (UAE-G1181).
  const offersPaymobCard = paymentMethods.some((method) =>
    isPaymobCardMethod(method),
  );
  useEffect(() => {
    if (offersPaymobCard) warmUpPaymob(sessionCountry);
  }, [offersPaymobCard, sessionCountry]);

  // Prepare the inline card form when the session, provider or amount to pay changes. Only a method with a
  // card form has one: Paymob's Apple Pay / Google Pay is paid on Paymob's page (D195).
  // The form follows the shopper's pick, not the method the server has saved: it is prepared while the
  // save (which re-prices the checkout) runs, instead of after it (UAE-G1181 part 2). The backend checks
  // the pick as the save does; a total the save changes goes through the amount update (card kept).
  const pickedForForm =
    paymentMethods.find(
      (method) => method.zonePaymentMethodId === selectedPaymentId,
    ) ?? null;
  // The server still holds a choice that a rule has hidden: no form for that one.
  const selectedForForm =
    pickedForForm ?? (hiddenPick ? null : session?.selectedPaymentMethod) ?? null;
  // Same id whether it comes from the pick or the saved method: a pick restored on load that the server
  // already holds does not ask for the form twice.
  const inlineZonePaymentMethodId =
    selectedForForm?.zonePaymentMethodId ?? null;
  const inlineProvider =
    selectedForForm &&
    usesInlineCardForm({
      providerCode: selectedForForm.providerCode ?? "",
      methodCode: selectedForForm.methodCode ?? "",
    })
      ? (selectedForForm.providerCode?.toLowerCase() ?? "")
      : "";
  // What the card is charged: the amount left to pay, not the order total. A gift card, points or
  // store credit put on (or taken off) changes it while the total stays the same.
  const inlineAmount = Number(
    session?.totalsEstimate?.amountPayable ??
      session?.totalsEstimate?.total ??
      0,
  );
  useEffect(() => {
    const provider = inlineProvider;
    const amount = inlineAmount;
    if (
      !sessionId ||
      (provider !== "paymob" && provider !== "stripe") ||
      !(amount > 0)
    )
      return;
    let cancelled = false;
    let wake: (() => void) | null = null;
    const attemptKey = `${sessionId}|${provider}|${amount}|${inlineFormAttempt}`;
    const returnUrl = `${window.location.origin}/checkout`;
    const startedAt = Date.now();
    // Our call may hang (a replica going away, a dropped connection): given up after the timeout.
    // How long our session call took (the card form reports it with its other step times, UAE-G1181).
    let sessionMs: number | undefined;
    const open = async () => {
      const callStarted = Date.now();
      const form = await openInlineForm(sessionId, returnUrl, {
        signal: AbortSignal.timeout(INLINE_FORM_REQUEST_TIMEOUT_MS),
        zonePaymentMethodId: inlineZonePaymentMethodId,
      });
      sessionMs = Date.now() - callStarted;
      return form;
    };
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        wake = () => {
          window.clearTimeout(timer);
          resolve();
        };
      });
    const report = (
      reason: CardFormIssueReason,
      outcome: CardFormEventOutcome,
      attempt: number,
    ) =>
      reportCardFormEvent({
        provider,
        stage: "session",
        reason,
        outcome,
        attempt,
        elapsedMs: Date.now() - startedAt,
      });

    void (async () => {
      let lastReason: CardFormIssueReason | null = null;
      // One attempt, then automatic retries while the failure is safe to repeat (cardFormIssue.ts).
      for (let retriesUsed = 0; ; retriesUsed += 1) {
        let reason: CardFormIssueReason;
        try {
          // A card form for this provider is open and only the total changed: the open session takes
          // the new total inside Stripe's runServerUpdate, so the card the shopper typed stays
          // (tester 2026-12-12). Otherwise, or when the provider cannot, a new form is prepared.
          const prepared = preparedRef.current;
          const update =
            provider === "stripe" && prepared?.provider === "stripe"
              ? stripeServerUpdate()
              : null;
          let form: Awaited<ReturnType<typeof openInlineForm>> | null = null;
          if (update) {
            const kept = await update(async () => {
              form = await open();
              if (!form.amountUpdated)
                throw new Error("A new payment session was opened.");
            });
            if (cancelled) return;
            if (kept && form) return;
          }
          form ??= await open();
          if (cancelled) return;
          const usable =
            form.ready &&
            form.clientSecret &&
            form.correlationId &&
            form.provider &&
            // The form cannot be drawn without the provider's own key (it stayed on "Loading" for good).
            (form.provider === "paymob" ? form.publicKey : form.publishableKey);
          if (
            usable &&
            form.clientSecret &&
            form.correlationId &&
            form.provider
          ) {
            // A form of the same provider was open for another total: this one replaces it.
            const reopened =
              prepared?.provider === form.provider &&
              prepared.clientSecret !== form.clientSecret;
            preparedRef.current = {
              provider: form.provider,
              correlationId: form.correlationId,
              clientSecret: form.clientSecret,
              publicKey: form.publicKey,
              publishableKey: form.publishableKey,
              providerReference: form.providerReference,
              accountId: form.accountId,
            };
            setInlineFormIssue(null);
            setInlinePayment({
              provider: form.provider,
              orderId: "",
              clientSecret: form.clientSecret,
              publicKey: form.publicKey,
              publishableKey: form.publishableKey,
              ...(reopened ? { reopenedForNewTotal: true } : {}),
              // Same session, new total: the card form reads it again and keeps the card (UAE-G1181).
              ...(form.amountUpdated ? { amountUpdatedAt: Date.now() } : {}),
              ...(sessionMs != null ? { sessionMs } : {}),
            });
            if (lastReason) report(lastReason, "recovered", retriesUsed);
            return;
          }
          reason = form.ready
            ? "provider_error"
            : (form.reason ?? "provider_error");
        } catch (error) {
          if (cancelled) return;
          reason = requestFailureReason(error);
        }
        lastReason = reason;
        const delay = retriesBySelf(reason)
          ? autoRetryDelay(retriesUsed)
          : null;
        report(reason, delay == null ? "failed" : "retrying", retriesUsed);
        if (delay == null) {
          setInlineFormIssue({ key: attemptKey, issue: cardFormIssue(reason) });
          return;
        }
        await sleep(delay);
        if (cancelled) return;
      }
    })();
    return () => {
      cancelled = true;
      wake?.();
    };
  }, [
    sessionId,
    inlineProvider,
    inlineAmount,
    inlineFormAttempt,
    inlineZonePaymentMethodId,
  ]);

  // Card-form failures and recoveries are filed under this checkout (backend log, card_form_event).
  useEffect(() => {
    setCardFormReportCheckout(sessionId);
  }, [sessionId]);

  const retryInlineForm = useCallback(
    () => setInlineFormAttempt((attempt) => attempt + 1),
    [],
  );
  const inlineFormIssueNow =
    inlineFormIssue?.key ===
    `${sessionId}|${inlineProvider}|${inlineAmount}|${inlineFormAttempt}`
      ? inlineFormIssue.issue
      : null;
  const inlineFormFailed = inlineFormIssueNow !== null;

  const chooseDelivery = useCallback(
    async (
      zoneDeliveryMethodId: string,
      pickupPointId?: string,
    ): Promise<boolean> => {
      const method = deliveryMethods.find(
        (d) => d.zoneDeliveryMethodId === zoneDeliveryMethodId,
      );
      if (!method || !sessionId) return false;
      const previous = deliveryChoiceRef.current;
      deliveryChoiceRef.current = zoneDeliveryMethodId;
      setSelectedDeliveryId(zoneDeliveryMethodId);
      try {
        // The response is the server re-quote, including P6 promotion eligibility.
        const chosen = await (pickupPointId
          ? selectDeliveryMethod(
              sessionId,
              method.deliveryMethodId,
              pickupPointId,
            )
          : selectDeliveryMethod(sessionId, method.deliveryMethodId));
        pickupPointRef.current =
          chosen.selectedDeliveryMethod?.pickupPoint?.id ?? null;
        setSession(chosen);
        reportCheckoutStep("shipping", chosen, method.methodCode);
        if (pickupPointId) setErrorMsg(null);
        return true;
      } catch (e) {
        deliveryChoiceRef.current = previous;
        setSelectedDeliveryId(previous);
        setErrorMsg(checkoutErrorMessage(e));
        return false;
      }
    },
    [deliveryMethods, sessionId],
  );

  const choosePayment = useCallback(
    async (zonePaymentMethodId: string) => {
      const method = paymentMethods.find(
        (p) => p.zonePaymentMethodId === zonePaymentMethodId,
      );
      if (!method || !sessionId) return;
      paymentChoiceRef.current = zonePaymentMethodId;
      paymentPickRef.current = method;
      setHiddenPick(null);
      setSelectedPaymentId(zonePaymentMethodId);
      // The card form's `loaded` report says how long the shopper waited from this tap (UAE-G1181).
      setCardFormPickedAt(usesInlineCardForm(method) ? Date.now() : null);
      storeZonePaymentMethodId(method.zonePaymentMethodId);
      storePaymentMethodId(method.paymentMethodId);
      storePaymentProviderCode(method.providerCode ?? "");
      try {
        // The response is the server re-quote, including P6 promotion eligibility.
        setSession(
          await selectPaymentMethod(sessionId, method.paymentMethodId),
        );
      } catch (e) {
        setErrorMsg(checkoutErrorMessage(e));
      }
    },
    [paymentMethods, sessionId],
  );

  const goToConfirmation = useCallback(
    (orderId: string) => {
      clearDeclinedPayments();
      window.location.replace(checkoutHref(`/order-confirmation/${orderId}`));
      clearCart();
      setCartId(null);
      clearCartId();
      clearCheckoutSessionId();
    },
    [clearCart, setCartId],
  );

  /**
   * The unpaid order placed on this page cannot be paid any more as it is: release it, take its bag
   * back and open a new checkout for it. Null when that is not possible (the checkout says why) or
   * the order was paid after all (the shopper goes to its confirmation).
   */
  const releasePlacedOrder = useCallback(
    async (heldId: string): Promise<CheckoutSessionResponse | null> => {
      const stop = (message: string) => {
        setErrorMsg(message);
        setStatus("ready");
        return null;
      };
      setStatus("submitting");
      setErrorMsg(null);
      let released: Awaited<ReturnType<typeof returnToCheckout>>;
      try {
        released = await returnToCheckout(heldId, { provider: null });
      } catch (e) {
        return stop(checkoutErrorMessage(e, copy("checkout.err.retryPayment")));
      }
      if (released.kind === "paid") {
        goToConfirmation(heldId);
        return null;
      }
      if (released.kind === "kept")
        return stop(copy("checkout.state.keptError"));
      placedOrderIdRef.current = null;
      placedMethodRef.current = null;
      preparedRef.current = null;
      setInlinePayment(null);
      const reopenedCartId = useCartStore.getState().cartId;
      if (!reopenedCartId) return stop(copy("checkout.err.start"));
      try {
        const next = await createCheckoutFromCart({ cartId: reopenedCartId });
        sessionSigRef.current = commerceSignature(
          useCartStore.getState().lines,
        );
        adopt(next);
        return next;
      } catch (e) {
        return stop(checkoutErrorMessage(e, copy("checkout.err.start")));
      }
    },
    [adopt, copy, goToConfirmation],
  );

  // The gateway takes only a few tries per payment, then refuses every Pay without a word. That
  // payment is over: the order gives its bag back and a new card form opens, with the reason said.
  const onTriesUsed = useEffectEvent(async () => {
    unlockBag("card");
    const heldId = placedOrderIdRef.current;
    if (!heldId) return;
    if (!(await releasePlacedOrder(heldId)) || pageLeftRef.current) return;
    setStatus("ready");
    setErrorMsg(copy("checkout.err.cardTriesUsed"));
  });
  useEffect(() => onPaymobTriesUsed(() => void onTriesUsed()), []);

  // C.4 → C.7 — address, validate, place, pay.
  const runSubmitCheckout = useCallback(
    async (
      values: CheckoutSubmitValues,
      options: CheckoutSubmitOptions,
      /** Set to the order whose payment is open on this page, once it is ready to be paid. */
      outcome: { orderId: string | null },
    ) => {
      if (!session) return;
      // The bag change is still being priced: pay once the new total is in.
      if (updatingRef.current) return;
      // The session the order is placed from: a new one when a held order is released below.
      let active = session;
      const delivery = deliveryMethods.find(
        (d) =>
          d.zoneDeliveryMethodId ===
          (deliveryChoiceRef.current ?? selectedDeliveryId),
      );
      const payment = paymentMethods.find(
        (p) =>
          p.zonePaymentMethodId ===
          (paymentChoiceRef.current ?? selectedPaymentId),
      );
      const payableRaw =
        session.totalsEstimate?.amountPayable ??
        session.promotions?.totals?.amountPayable ??
        session.promotionSnapshot?.totals?.amountPayable;
      const payable =
        payableRaw == null || payableRaw === "" ? null : Number(payableRaw);
      const covered = payable === 0;
      if (!delivery) return setErrorMsg(copy("checkout.err.chooseShipping"));
      if (
        delivery.needsPickupPoint &&
        !session.selectedDeliveryMethod?.pickupPoint
      ) {
        const picker = document.getElementById(PICKUP_POINT_ID);
        picker?.scrollIntoView({ block: "center" });
        picker?.focus({ preventScroll: true });
        return setErrorMsg(
          copy("checkout.issue.CHECKOUT_PICKUP_POINT_REQUIRED"),
        );
      }
      if (!covered && !payment)
        return setErrorMsg(copy("checkout.err.choosePayment"));
      if (
        staffDiscountPaymentBlocked(
          readEmployeeCheckout(
            session.staffPurchase ?? session.employeeCheckout,
          ),
        )
      ) {
        return setErrorMsg(copy("checkout.err.staffPreview"));
      }

      const confirmInlinePay = (orderId: string) => {
        outcome.orderId = orderId;
        // A wallet-confirmed submit is paid by the wallet that started it, with the result.
        if (options.walletConfirmed) return;
        // The shopper left while the order was being placed: nobody is paying it, and a lock set now
        // would close their bag on another page (owner, 2026-12-23).
        if (pageLeftRef.current) return;
        // Held from here, so the bag never opens between the order and its card form; the form
        // lets it go when the payment ends.
        lockBag("card", { limitMs: PAYMENT_ANSWER_LIMIT_MS });
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent("sa-inline-pay", { detail: { orderId } }),
          );
        }, 0);
      };

      const usesCardForm = Boolean(payment && usesInlineCardForm(payment));
      // Paid in a card form on this page that has not loaded (or failed): no order is placed, so
      // an order never exists without a way to pay it (tester HIGH 1, 2026-12-12). A card paid on
      // this page with its details not filled in: no order is placed either (tester 2026-12-12:
      // empty card fields placed an unpaid order). Neither applies to a payment the shopper
      // already confirmed in Apple Pay / Google Pay (Stripe): it brings its own card.
      const cardFormBlock = cardFormBlocksOrder({
        usesCardForm,
        covered,
        walletConfirmed: options.walletConfirmed === true,
        status: inlineCardFormStatus(),
        incomplete: inlineCardIncomplete(),
      });
      if (cardFormBlock === "failed")
        return setErrorMsg(copy("checkout.pay.cardFormFailed"));
      if (cardFormBlock === "loading") return;
      if (cardFormBlock === "incomplete") {
        flagInlineCardIncomplete();
        return;
      }
      const preparedForMethod =
        preparedRef.current &&
        payment &&
        ((isStripePaymentMethod(payment) &&
          preparedRef.current.provider === "stripe") ||
          (isPaymobCardMethod(payment) &&
            preparedRef.current.provider === "paymob"))
          ? preparedRef.current
          : null;

      const paymentMethodArg = {
        zonePaymentMethodId: payment?.zonePaymentMethodId,
        paymentMethodId: payment?.paymentMethodId,
        providerCode: payment?.providerCode,
      };

      // The order is placed; only starting the payment failed.
      const paymentStartError = (e: unknown, gatewayFallback: string) => {
        if (e instanceof PaymentRejectedError) {
          return e.messages[tabbyLang(document.documentElement.lang)];
        }
        if (e instanceof PaymentGatewayError) {
          if (payment && isTamaraPaymentMethod(payment))
            return tamaraStartFailureMessage(e.warnings, copy);
          return payment && isTabbyPaymentMethod(payment)
            ? tabbyStartFailureMessage(e.warnings, copy)
            : gatewayFallback;
        }
        return checkoutErrorMessage(e);
      };

      const payPlacedOrder = async (orderId: string) => {
        const started = await startPayment(
          orderId,
          (href) => window.location.assign(checkoutHref(href)),
          paymentMethodArg,
          { inline: true, prepared: preparedForMethod },
        );
        if (started.kind === "inline" && started.inline) {
          setInlinePayment({ ...started.inline, orderId });
          setStatus("ready");
          // The card form holds the prepared session. If the payment was opened
          // with a different one (e.g. the market's payment account changed),
          // confirming now would pay a session no payment points to: show the new
          // form and let the shopper enter the card again.
          if (
            preparedForMethod &&
            started.inline.clientSecret !== preparedForMethod.clientSecret
          ) {
            preparedRef.current = null;
            setErrorMsg(copy("checkout.err.cardAgain"));
            return started;
          }
          confirmInlinePay(orderId);
        }
        return started;
      };

      if (
        placedOrderIdRef.current &&
        payment &&
        payment.zonePaymentMethodId !== placedMethodRef.current
      ) {
        // The order on this page was placed with another method (its card was declined) and
        // the shopper now pays another way. That order can only be paid the way it was placed:
        // release it, take its bag back and place the order again with the new method.
        // Paying the old order with the new method left a card order "processing" forever.
        const reopened = await releasePlacedOrder(placedOrderIdRef.current);
        if (!reopened) return;
        active = reopened;
      }

      /**
       * Pays the placed order as chosen. A card is only sent once the server has started this order's payment (641); the
       * confirmation only opens once there is nothing left to start (640).
       */
      const startChosen = async (orderId: string) => {
        if (usesCardForm) {
          if (paymentStartedFor(orderId)) {
            setStatus("ready");
            confirmInlinePay(orderId);
            return;
          }
          const started = await payPlacedOrder(orderId);
          if (started.kind !== "inline") goToConfirmation(orderId);
          return;
        }
        if (covered) {
          goToConfirmation(orderId);
          return;
        }
        // Telr (and other HPP): await initiate and redirect promptly.
        // Do not land on confirmation first — that looked like a paid order.
        const started = await startPayment(
          orderId,
          payment && usesHostedRedirect(payment)
            ? timedRedirect(payment.providerCode)
            : (href) => window.location.assign(checkoutHref(href)),
          paymentMethodArg,
        );
        if (started.kind !== "redirect") goToConfirmation(orderId);
      };
      const payOrder = async (orderId: string) => {
        try {
          await startChosen(orderId);
        } catch (e) {
          // The start may have worked and only its answer was lost: a method that needs nobody (cash, the test payment)
          // is then done, and starting it again is refused as "cannot be paid". The order itself says which it is.
          if (!(await paidAfterAll(orderId, [0]))) throw e;
          goToConfirmation(orderId);
        }
      };

      if (placedOrderIdRef.current) {
        setErrorMsg(null);
        setStatus("submitting");
        try {
          await payOrder(placedOrderIdRef.current);
        } catch (e) {
          setErrorMsg(
            paymentStartError(
              e,
              copy(
                usesCardForm
                  ? "checkout.err.cardStart"
                  : "checkout.err.paymentStart",
              ),
            ),
          );
          setStatus("ready");
        }
        return;
      }

      setStatus("submitting");
      setErrorMsg(null);
      // The last press got no answer (642): was the order placed? Asked before anything is saved, because a placed checkout
      // takes no changes any more.
      const submitted = JSON.stringify([
        values,
        delivery.zoneDeliveryMethodId,
        payment?.zonePaymentMethodId ?? null,
      ]);
      let placedBefore: OrderResponse | null = null;
      if (
        unansweredRef.current?.checkoutSessionId === active.checkoutSessionId
      ) {
        const unanswered = unansweredRef.current;
        placedBefore = await orderOfCheckout(active.checkoutSessionId).catch(
          () => null,
        );
        if (placedBefore) unansweredRef.current = null;
        if (placedBefore && unanswered.submitted !== submitted) {
          // They changed something since: that order is given back and a new one is placed with what they see now.
          const reopened = await releasePlacedOrder(placedBefore.orderId);
          if (!reopened) return;
          active = reopened;
          placedBefore = null;
          setStatus("submitting");
        }
      }
      const id = active.checkoutSessionId;
      let placedOrderId: string | null = null;
      // What the shopper is agreeing to: the amounts on screen at this click.
      // The steps below re-quote the checkout, so the backend compares its
      // fresh quote with these and stops if they differ (QA-048).
      const shownTotals = active.totalsEstimate;
      // The chosen method can no longer be used: the reason and the methods that can are read
      // before the shopper gets the page back, so the next try is not refused the same way.
      // True: a rule hides it, which the checkout says by the method's name.
      const reopenPaymentChoice = async (
        known?: CheckoutSessionResponse,
      ): Promise<boolean> => {
        const fresh = known ?? (cartId ? await rereadSession(id, cartId) : null);
        if (fresh) adopt(fresh);
        return refreshPaymentMethods(
          id,
          fresh?.paymentRules ?? paymentRulesRef.current,
        ).catch(() => false);
      };

      try {
        const saveAndCheck = async (): Promise<boolean> => {
          const countryCode = active.context?.countryCode;
          const addressSnapshot = buildAddressSnapshot(values.shipping, {
            email: values.email,
            countryCode,
            parts: values.shippingParts,
          });
          const addressDto: SetAddressDto =
            values.billingSameAsShipping || !values.billing
              ? { addressSnapshot, billingSameAsShipping: true }
              : {
                  addressSnapshot,
                  billingAddressSnapshot: buildAddressSnapshot(values.billing, {
                    email: values.email,
                    countryCode,
                    parts: values.billingParts,
                  }),
                };
          await placeSendRef.current;
          const addressed = await setCheckoutAddress(id, addressDto);
          // This address has the chosen method hidden: said now, before anything is placed.
          if (!covered && hiddenByRule(payment, addressed?.paymentRules)) {
            const said = await reopenPaymentChoice(addressed);
            if (!said) setErrorMsg(copy("checkout.issue.PAYMENT_METHOD_UNAVAILABLE"));
            setStatus("ready");
            return false;
          }

          // The market's checkout questions: only sent when it asks some, so a
          // market without questions makes exactly the calls it always made.
          // Only this session's questions are sent (the backend refuses others).
          const questions = active.questions ?? [];
          if (questions.length > 0) {
            await setCheckoutAnswers(
              id,
              answersForSubmit(questions, values.answers),
            );
          }

          // The marketing boxes, only when this checkout shows some; an empty list clears a tick the
          // shopper took back.
          const boxes = active.marketing?.boxes ?? [];
          if (boxes.length > 0) {
            const choice = marketingChoice(boxes, values.marketing);
            const sent = sentTicksRef.current;
            try {
              await setCheckoutMarketing(id, choice);
              sentTicksRef.current = new Set(choice);
            } catch (e) {
              if (!canOrderWithoutSavingTicks(boxes, choice, sent)) throw e;
              // The request may still have arrived.
              sentTicksRef.current = new Set([...sent, ...choice]);
            }
          }

          // Re-assert both choices right before validating: the background
          // selections from the method-loading effect may still be in flight. One request, one
          // rebuild of the totals (QA-123).
          await selectCheckoutMethods(id, {
            deliveryMethodId: delivery.deliveryMethodId,
            paymentMethodId: payment?.paymentMethodId,
          });
          if (payment) {
            storeZonePaymentMethodId(payment.zonePaymentMethodId);
            storePaymentMethodId(payment.paymentMethodId);
            storePaymentProviderCode(payment.providerCode ?? "");
          }

          const validated = await validateCheckout(id);
          setSession(validated);
          if (validated.validation?.isValid !== true) {
            const said =
              validated.validationIssues?.some(
                (issue) => issue.issueType === "PAYMENT_METHOD_UNAVAILABLE",
              ) && (await reopenPaymentChoice());
            if (!said)
              setErrorMsg(checkoutIssueMessage(validated.validationIssues, copy));
            setStatus("ready");
            return false;
          }

          // Left checkout before the order was placed: they changed their mind, so none is placed.
          return !pageLeftRef.current;
        };
        if (!placedBefore && !(await saveAndCheck())) return;
        reportCheckoutStep("shipping", active, delivery.methodCode);
        reportCheckoutStep("payment", active, payment?.methodCode);

        // Keyed by session: a retry can't double-place, but a session rebuilt
        // after a bag change gets its own order.
        const place = async (): Promise<OrderResponse> => {
          try {
            return await placeOrder({
              checkoutSessionId: id,
              idempotencyKey: `order-${id}`,
              expectedTotal: shownTotals?.total ?? undefined,
              expectedAmountPayable: shownTotals?.amountPayable ?? undefined,
              adMeasurement: adMeasurement(),
            });
          } catch (e) {
            if (!answerLost(e)) throw e;
            unansweredRef.current = { checkoutSessionId: id, submitted };
            const placed = await orderPlacedAnyway(id);
            if (!placed) throw e;
            unansweredRef.current = null;
            return placed;
          }
        };
        const order = placedBefore ?? (await place());
        placedOrderId = order.orderId;
        placedOrderIdRef.current = order.orderId;
        placedMethodRef.current = payment?.zonePaymentMethodId ?? null;
        storeOrderId(order.orderId);
        if (order.orderNumber) storeOrderNumber(order.orderNumber);
        const tracking = order.guestTracking;
        if (
          order.orderNumber &&
          tracking?.orderAccessToken &&
          !tracking.previouslyIssued
        ) {
          // The guest opens this order's tracking page from this device with it (UAE-G716).
          storeTrackingProof(order.orderNumber, {
            orderAccessToken: tracking.orderAccessToken,
          });
        }
        resetPayAttempt();
        void queryClient.invalidateQueries({ queryKey: ["customer-orders"] });

        if (covered || isPaidStatus(order.paymentStatus)) {
          // Wallet / gift card fully covered, or cash, which the server places with the order (640): no payment step.
          goToConfirmation(order.orderId);
          return;
        }

        // Left while it was being placed: no payment is opened on them. The order stays unpaid, and
        // their bag comes back when they next change it or check out, like any payment they leave.
        if (
          pageLeftRef.current &&
          (usesCardForm || (payment && usesHostedRedirect(payment)))
        )
          return;

        // The test payment, cash with a server from before it was placed with the order, and every other method: the page
        // waits for the start. It used to leave first and start on the side, and a lost request left an order that read
        // "confirmed" and was cancelled an hour later (640).
        await payOrder(order.orderId);
        return;
      } catch (e) {
        if (placedOrderId) {
          setErrorMsg(paymentStartError(e, copy("checkout.err.cardStart")));
          setStatus("ready");
          return;
        }
        const said =
          e instanceof ApiClientError &&
          PAYMENT_REFUSED_CODES.has(e.code ?? "") &&
          (await reopenPaymentChoice());
        if (!said) setErrorMsg(checkoutErrorMessage(e));
        setStatus("ready");
        if (
          e instanceof ApiClientError &&
          ORDER_CHANGED_CODES.has(e.code ?? "") &&
          cartId
        ) {
          // The order changed while the shopper was checking out (offer ended,
          // price changed, item out of stock): reload, then show exactly what
          // changed before anything is placed or charged (QA-048).
          let cart: Awaited<ReturnType<typeof getActiveCart>> | null = null;
          let next: CheckoutSessionResponse | null = null;
          // PRICING_CHANGED: the server kept its new quote on this same session (its delivery
          // method and address too): read it back instead of rebuilding, even when the bag
          // can't be read below.
          const reread =
            e.code === "PRICING_CHANGED"
              ? rereadSession(active.checkoutSessionId, cartId)
              : Promise.resolve(null);
          try {
            cart = await getActiveCart(cartId);
            setCartFromApi(cart);
            // BUG-015: the session is for this bag from now on. Set at once, so the bag-changed
            // effect above does not rebuild the session as well (two rebuilds raced, and the
            // modal compared against a new session with no delivery method yet).
            sessionSigRef.current = commerceSignature(
              useCartStore.getState().lines,
            );
            next = await reread;
            next ??= await rebuildSession(
              cartId,
              active,
              useCartStore.getState().lines,
            );
            sessionSigRef.current = commerceSignature(
              useCartStore.getState().lines,
            );
            adopt(next);
          } catch {
            // No orderable item left: `next` stays null.
          }
          if (!next) {
            // The bag could not be read: the session the server re-quoted is still used, so
            // the next Pay sends the total the shopper agreed to.
            const kept = await reread;
            if (kept) {
              next = kept;
              adopt(kept);
            }
          }
          const names = new Map(
            [...(cart?.items ?? []), ...(cart?.unavailableItems ?? [])].map(
              (item) => [item.sku, item.productName ?? item.sku] as const,
            ),
          );
          setOrderChanges(
            describeOrderChanges(
              session,
              next ? withQuotedMoney(next, e) : null,
              (sku) => names.get(sku) ?? sku,
            ),
          );
          lastSubmitRef.current = values;
        }
      }
    },
    [
      copy,
      session,
      deliveryMethods,
      paymentMethods,
      selectedDeliveryId,
      selectedPaymentId,
      queryClient,
      goToConfirmation,
      releasePlacedOrder,
      cartId,
      setCartFromApi,
      adopt,
      refreshPaymentMethods,
    ],
  );

  const retry = useCallback(() => {
    if (!cartId || lines.some((line) => line.isSellable === false)) return;
    setErrorMsg(null);
    setStatus("loading");
    methodsSessionRef.current = null;
    void start(cartId, lines);
  }, [cartId, lines, start]);

  /**
   * Places the order and opens its payment. Resolves with the order whose payment is open on this
   * page (to be paid there), or null when none is: a missing choice, a price or stock change, an
   * error (the checkout says why), or a payment that left the page (a hosted gateway).
   */
  const submitCheckout = useCallback(
    async (
      values: CheckoutSubmitValues,
      options: CheckoutSubmitOptions = {},
    ): Promise<string | null> => {
      const outcome: { orderId: string | null } = { orderId: null };
      submittingRef.current = true;
      try {
        await runSubmitCheckout(values, options, outcome);
      } finally {
        submittingRef.current = false;
      }
      return outcome.orderId;
    },
    [runSubmitCheckout],
  );

  const dismissOrderChanges = useCallback(() => {
    setOrderChanges(null);
    setErrorMsg(null);
  }, []);

  const confirmOrderChanges = useCallback(() => {
    const values = lastSubmitRef.current;
    setOrderChanges(null);
    setErrorMsg(null);
    if (values) void submitCheckout(values);
  }, [submitCheckout]);

  // Placing the order, or leaving for the payment page: the bag stays as it is being paid.
  useBagLockScope();
  useEffect(() => {
    pageLeftRef.current = false;
    return () => {
      pageLeftRef.current = true;
    };
  }, []);
  const placing = status === "submitting";
  useEffect(() => {
    if (!placing) return;
    lockBag("placing");
    // Back from the payment page to this same page (kept by the browser): nothing is being placed.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) unlockBag("placing");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      unlockBag("placing");
    };
  }, [placing]);

  // Stripe's own Pay reads this too: it never pays the old total (tester 2026-12-12).
  const updating = cartSyncing || refreshing;
  useEffect(() => {
    setCheckoutUpdating(updating);
  }, [updating]);
  useEffect(() => () => setCheckoutUpdating(false), []);

  return {
    session,
    /**
     * The bag changed and the order total is being brought up to date (a line is being added,
     * changed or removed, then the session refreshed): the summary says so and Pay waits.
     */
    updating,
    deliveryMethods: pricedDeliveryMethods,
    paymentMethods,
    selectedDeliveryId,
    selectedPaymentId,
    // No cart means nothing to check out — unless an order was just placed
    // and consumed it, in which case we're mid-redirect to payment.
    status:
      cartId || status === "submitting" || inlinePayment
        ? // A multi-country market waiting for the shopper's country is ready for it (UAE-G825).
          status === "loading" &&
          sessionId &&
          destinationRequired &&
          !destination
          ? ("ready" as CheckoutStatus)
          : status
        : ("idle" as CheckoutStatus),
    errorMsg:
      errorMsg ??
      // With nothing left to choose, the payment section itself says so (noOptions).
      (hiddenPick && paymentMethods.length > 0
        ? copy("checkout.pay.hiddenNow", { method: hiddenPick.displayName })
        : null),
    /** Every way to pay is hidden by the market's rules for this bag, amount or address. */
    allPaymentHidden:
      paymentMethods.length === 0 && Boolean(session?.paymentRules?.hidden.length),
    sendPlace,
    /** What changed when the order was placed; shown in the order-changed step. */
    orderChanges,
    /** Agree to the changed order and place it with the same details. */
    confirmOrderChanges,
    /** Close the order-changed step to review the bag or checkout first. */
    dismissOrderChanges,
    chooseDelivery,
    choosePayment,
    submitCheckout,
    retry,
    adoptSession,
    inlinePayment,
    inlineFormFailed,
    /** Why the card form could not be opened (what the panel says), or null. */
    inlineFormIssue: inlineFormIssueNow,
    retryInlineForm,
  };
}

const REDIRECT_PROVIDERS = new Set<RedirectProvider>([
  "telr",
  "tabby",
  "tamara",
  "amwal",
]);

/**
 * The redirect to a payment gateway's own page, with how long our start-payment call took reported
 * first (UAE-G1181: the wait a shopper sees before the gateway's page, for every redirect gateway).
 */
function timedRedirect(
  providerCode: string | null | undefined,
): (href: string) => void {
  const startedAt = Date.now();
  const provider = (providerCode ?? "").toLowerCase() as RedirectProvider;
  return (href) => {
    if (REDIRECT_PROVIDERS.has(provider)) {
      reportCardFormEvent({
        provider,
        stage: "redirect",
        reason: "ok",
        outcome: "loaded",
        attempt: 0,
        elapsedMs: Date.now() - startedAt,
      });
    }
    window.location.assign(checkoutHref(href));
  };
}
