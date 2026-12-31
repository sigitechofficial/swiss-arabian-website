"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { readCurrencyCode } from "@/lib/format/money";
import type { ApiCart, CartLineLimit, CartPendingPayment, CartValidation } from "@/features/cart/types/cart";
import {
  readEmployeeCheckout,
  type EmployeeCheckoutView,
} from "@/features/employeeBenefits/types/employeeCheckout";
import {
  readLoyaltyRedemption,
  type LoyaltyRedemptionView,
} from "@/features/loyalty/types/loyalty";
import {
  readPromotionSnapshot,
  type PromotionSnapshotV1,
} from "@/features/promotions/types/promotions";
import { bagKey, endedOffers, quotedOffers, type QuotedOffer, type QuotedOffers } from "@/features/promotions/utils/endedOffers";
import { marketScopedStorage } from "@/lib/storefront/brandStorage";
import { currentCartMarket, isCurrentMarketCart } from "@/features/cart/utils/cartMarket";

export type CartLine = {
  cartItemId?: string;
  productId?: string;
  variantId: string;
  slug: string;
  title: string;
  imageUrl?: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  /**
   * Most this line can hold, from the cart answer: the lower of the stock and the market's
   * per-line limit (UAE-G461). Unknown: no limit shown.
   */
  maxQuantity?: number;
  /** Which limit `maxQuantity` is, so the bag words it right. */
  limitedBy?: CartLineLimit;
  sizeLabel?: string;
  notes?: string[];
  isSellable?: boolean;
  /** Backed by the server cart (real sku/variantId) — edits sync to the API. */
  remote?: boolean;
  /** Set on a held line: OUT_OF_STOCK or UNAVAILABLE. */
  heldStatus?: string;
  /** Why it is held: OUT_OF_STOCK, NO_LONGER_SOLD, NOT_IN_MARKET or UNAVAILABLE. Absent from older servers. */
  heldReason?: string;
  /** What the shopper asked for, while the line holds fewer because fewer are left. */
  askedQuantity?: number;
};

/** One lowering of one line ("5 to 3"): closing its note keeps it closed until the line is lowered again. */
export function loweredNoteKey(line: Pick<CartLine, "cartItemId" | "askedQuantity" | "quantity">): string | null {
  if (!line.cartItemId || line.askedQuantity == null || line.askedQuantity <= line.quantity) return null;
  return `${line.cartItemId}:${line.askedQuantity}:${line.quantity}`;
}

type CartTotals = {
  subtotal: number;
  total: number;
  discount: number;
  /**
   * The goods after every merchandise discount, as the server worked it out (`merchandiseNetEstimate`,
   * D83): the bag shows it and never subtracts itself. Null from a server that does not send it.
   */
  merchandiseNet?: number | null;
  shipping: number;
  /**
   * True when `shipping` is the server's estimate of the market's standard delivery (already in
   * `total`): the bag names it "Standard delivery". False: no estimate (delivery at checkout).
   */
  shippingEstimated?: boolean;
  /**
   * The code of the market's standard delivery method the estimate prices (the server's
   * `deliveryEstimate.methodCode`); null without an estimate. Free delivery on this method needs
   * no method name (user, 2026-12-15).
   */
  shippingMethodCode?: string | null;
  /** That method's own fee before free delivery (`deliveryEstimate.listFee`); null: none or not known. */
  shippingListFee?: number | null;
  tax: number;
  /**
   * Market tax label (VAT) and whether prices already include it. Optional:
   * carts persisted in the browser before tax policies existed lack them.
   */
  taxLabel?: string;
  /** The tax label in every language (`{ en, ar, … }`). */
  taxLabels?: Readonly<Record<string, string>> | null;
  taxIncluded?: boolean;
  amountPayable: number | null;
  /** The server's payable rounding (≤ 0): what is due was rounded down to the market's step. */
  payableRounding?: number | null;
  currency: string;
  itemCount: number;
  totalQty: number;
};

type CartState = {
  lines: CartLine[];
  /**
   * The language the lines' names were written in (the last bag answer's, QA-115). After a language
   * switch the kept bag is in the other language until the new answer lands.
   */
  linesLanguage: string | null;
  /**
   * Out of stock / unavailable right now: shown in the bag, left out of the
   * order and the totals. Never persisted: only the server knows.
   */
  unavailableLines: CartLine[];
  /** Notes about a lowered quantity the shopper has closed (`loweredNoteKey`), kept over a reload. */
  closedLoweredNotes: string[];
  closeLoweredNote: (line: CartLine) => void;
  cartId: string | null;
  totals: CartTotals | null;
  promotions: PromotionSnapshotV1 | null;
  /** What the last server answer gave for the bag, kept over a reload to notice an offer that ended. */
  quoted: QuotedOffers | null;
  /** The offers the shop stopped while the bag stayed the same; empty again once the bag changes. */
  offersEnded: QuotedOffer[];
  loyaltyRedemption: LoyaltyRedemptionView | null;
  employeeCheckout: EmployeeCheckoutView | null;
  /** True when the server reduced an existing reservation after a bag change. */
  loyaltyAdjusted: boolean;
  validation: CartValidation | null;
  /**
   * The server says an unpaid order holds this bag (checkout QA-006). Never
   * persisted: only the server knows whether it is still true.
   */
  pendingPayment: CartPendingPayment | null;
  /**
   * When the bag on screen last came from the server (ms since epoch). Every server answer with a
   * bag has had its lines checked (stock, prices, offers: the server's checkedBag), so a page that
   * needs a checked bag can skip its own check while this is recent (QA-123). Never persisted.
   */
  checkedAt: number | null;
  /** Optimistic edits are still being written to the API in the background. */
  syncing: boolean;
  setSyncing: (syncing: boolean) => void;
  /**
   * The last try to price the bag ended without a server cart (no connection, a server error), so
   * the bag has lines but no totals and nothing more is on its way: the bag page says so and
   * offers to try again, instead of "updating" for ever (user, 2026-12-15). Cleared by the next
   * try and by any server cart. Never persisted.
   */
  quoteFailed: boolean;
  setQuoteFailed: (failed: boolean) => void;
  addLine: (line: Omit<CartLine, "quantity"> & { quantity?: number }) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeLine: (variantId: string) => void;
  clear: () => void;
  clearPromotions: () => void;
  clearLoyaltyAdjusted: () => void;
  setCartId: (id: string | null) => void;
  setValidation: (v: CartValidation | null) => void;
  setCartFromApi: (cart: ApiCart) => void;
  itemCount: () => number;
  /**
   * The server quote's subtotal; null until a server cart has priced the bag (after a local edit,
   * a reload or a failed sync). Never summed from the lines' stored prices (UAE-G461).
   */
  subtotal: () => number | null;
};

type PersistedCartState = Pick<CartState, "lines" | "quoted">;

/** "ar-AE" → "ar"; nothing → null. */
function baseLanguageOf(code: string | null | undefined): string | null {
  const base = code?.trim().toLowerCase().split("-")[0];
  return base ? base : null;
}

export const useCartStore = create<CartState>()(
  persist<CartState, [], [], PersistedCartState>(
    (set, get) => ({
      lines: [],
      linesLanguage: null,
      unavailableLines: [],
      closedLoweredNotes: [],
      closeLoweredNote: (line) => {
        const key = loweredNoteKey(line);
        // The last few are enough: a line that is gone never asks again.
        if (key) set((state) => ({ closedLoweredNotes: [...state.closedLoweredNotes, key].slice(-20) }));
      },
      cartId: null,
      totals: null,
      promotions: null,
      quoted: null,
      offersEnded: [],
      loyaltyRedemption: null,
      employeeCheckout: null,
      loyaltyAdjusted: false,
      validation: null,
      pendingPayment: null,
      checkedAt: null,
      syncing: false,
      quoteFailed: false,

      setSyncing: (syncing) => set(syncing ? { syncing, quoteFailed: false } : { syncing }),
      setQuoteFailed: (quoteFailed) => set({ quoteFailed }),

      // Local edits clear the server `totals`: they're stale the moment a
      // line changes. Counts fall back to the lines; money waits for the next
      // server cart (the bag says "updating" meanwhile).
      addLine: (line) =>
        set((state) => {
          const existing = state.lines.find(
            (item) => item.variantId === line.variantId,
          );
          if (existing) {
            return {
              totals: null,
              employeeCheckout: null,
              lines: state.lines.map((item) =>
                item.variantId === line.variantId
                  ? {
                      ...item,
                      quantity: item.quantity + (line.quantity ?? 1),
                      imageUrl: line.imageUrl ?? item.imageUrl,
                      sizeLabel: line.sizeLabel ?? item.sizeLabel,
                      notes: line.notes?.length ? line.notes : item.notes,
                      remote: line.remote ?? item.remote,
                    }
                  : item,
              ),
            };
          }
          return {
            totals: null,
            employeeCheckout: null,
            lines: [...state.lines, { ...line, quantity: line.quantity ?? 1 }],
          };
        }),

      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          totals: null,
          employeeCheckout: null,
          lines:
            quantity <= 0
              ? state.lines.filter((item) => item.variantId !== variantId)
              : state.lines.map((item) =>
                  item.variantId === variantId ? { ...item, quantity } : item,
                ),
        })),

      removeLine: (variantId) =>
        set((state) => ({
          totals: null,
          employeeCheckout: null,
          lines: state.lines.filter((item) => item.variantId !== variantId),
        })),

      clear: () =>
        set({
          lines: [],
          unavailableLines: [],
          totals: null,
          promotions: null,
          quoted: null,
          offersEnded: [],
          loyaltyRedemption: null,
          employeeCheckout: null,
          loyaltyAdjusted: false,
          validation: null,
          pendingPayment: null,
          checkedAt: null,
        }),

      /** Drop the previous market quote. Lines stay until the next server cart. */
      clearPromotions: () =>
        set({ promotions: null, quoted: null, offersEnded: [], totals: null, loyaltyRedemption: null, loyaltyAdjusted: false, employeeCheckout: null }),

      clearLoyaltyAdjusted: () => set({ loyaltyAdjusted: false }),

      setCartId: (id) => set({ cartId: id }),

      setValidation: (v) => set({ validation: v }),

      setCartFromApi: (cart) =>
        set((state) => {
          // Another market's cart (a late reply after a market switch) is never this bag (QA-17).
          if (!isCurrentMarketCart(cart)) return state;
          const localByVariant = new Map(
            state.lines.map((l) => [l.variantId, l]),
          );

          const toLine = (item: ApiCart["items"][number]): CartLine => {
            const vid = item.variantId ?? item.sku;
            const local = vid ? localByVariant.get(vid) : undefined;
            const unitPrice = Number(item.unitPriceEstimate ?? "0");
            const quantity = parseInt(item.quantity, 10) || 1;
            const priced = Number.isFinite(unitPrice) && unitPrice > 0;

            return {
              cartItemId: item.cartItemId,
              productId: item.productId ?? undefined,
              variantId: vid ?? item.cartItemId,
              slug: item.slug ?? local?.slug ?? "",
              title: item.productName ?? local?.title ?? "",
              imageUrl:
                local?.imageUrl ?? item.image ?? item.images?.[0]?.url ?? undefined,
              unitPrice: priced ? unitPrice : 0,
              // The line's currency, else the cart's (the API names one for every cart).
              currency: readCurrencyCode(item.currencyCode) ?? cart.currency,
              quantity,
              maxQuantity: item.maxQuantity ?? undefined,
              limitedBy: item.maxQuantityLimitedBy ?? undefined,
              askedQuantity: item.askedQuantity ? Number.parseInt(item.askedQuantity, 10) || undefined : undefined,
              // The product page's size ("EDP - 80ML") when the API sends it (C52), else the variant name.
              sizeLabel: item.size ?? item.variantName ?? local?.sizeLabel,
              notes: local?.notes,
              isSellable: item.sellabilitySummary?.isSellable !== false && priced,
              remote: true,
            };
          };
          const lines: CartLine[] = cart.items.map(toLine);
          const unavailableLines: CartLine[] = (cart.unavailableItems ?? []).map(
            (item) => ({ ...toLine(item), isSellable: false, heldStatus: item.status, heldReason: item.reason ?? undefined }),
          );

          const totals: CartTotals = {
            subtotal: Number(cart.subtotalEstimate ?? "0"),
            total: Number(cart.totalEstimate ?? "0"),
            discount: Number(cart.discountEstimate ?? "0"),
            merchandiseNet: cart.merchandiseNetEstimate != null ? Number(cart.merchandiseNetEstimate) : null,
            shipping: Number(cart.shippingEstimate ?? "0"),
            shippingEstimated: cart.deliveryEstimate != null,
            shippingMethodCode: cart.deliveryEstimate?.methodCode ?? null,
            shippingListFee: cart.deliveryEstimate?.listFee != null ? Number(cart.deliveryEstimate.listFee) : null,
            tax: Number(cart.taxEstimate ?? "0"),
            // No English fallback here: the summary words "VAT" in the page's language.
            taxLabel: cart.context?.taxDisplay?.taxLabel || undefined,
            taxLabels: cart.context?.taxDisplay?.taxLabels ?? null,
            taxIncluded: cart.context?.taxDisplay?.pricesIncludeTax === true,
            amountPayable: (() => {
              const raw =
                cart.amountPayable ?? cart.promotions?.totals?.amountPayable ?? null;
              if (raw == null || raw === "") return null;
              const parsed = Number(raw);
              return Number.isFinite(parsed) ? parsed : null;
            })(),
            payableRounding: (() => {
              const raw =
                cart.payableRounding ?? cart.promotions?.totals?.payableRounding ?? null;
              if (raw == null || raw === "") return null;
              const parsed = Number(raw);
              return Number.isFinite(parsed) ? parsed : null;
            })(),
            currency: cart.currency,
            itemCount: cart.itemCount ?? lines.length,
            totalQty:
              parseInt(cart.totalQuantity ?? "0", 10) ||
              lines.reduce((s, l) => s + l.quantity, 0),
          };

          const loyaltyRedemption = readLoyaltyRedemption(
            cart.loyaltyRedemption,
            cart.promotions,
          );
          const previousApplied = state.loyaltyRedemption?.appliedPoints ?? 0;
          const nextApplied = loyaltyRedemption?.appliedPoints ?? 0;
          const loyaltyAdjusted =
            state.loyaltyAdjusted ||
            (previousApplied > 0 && nextApplied > 0 && nextApplied < previousApplied);

          const promotions = readPromotionSnapshot(cart.promotions);
          const quoted = quotedOffers(bagKey(lines, cart.currency), promotions);
          const ended = endedOffers(state.quoted, quoted, promotions);
          const sameBag = state.quoted?.bag === quoted.bag;
          const stillEnded = (sameBag ? state.offersEnded : []).filter(
            (offer) => !quoted.offers.some((current) => current.code === offer.code),
          );

          return {
            lines,
            quoted,
            offersEnded: ended.length ? [...stillEnded, ...ended] : stillEnded,
            linesLanguage: baseLanguageOf(cart.context?.languageCode) ?? state.linesLanguage,
            unavailableLines,
            totals,
            promotions,
            employeeCheckout: readEmployeeCheckout(cart.staffPurchase ?? cart.employeeCheckout),
            loyaltyRedemption,
            loyaltyAdjusted,
            cartId: cart.cartId,
            validation: cart.validation ?? null,
            pendingPayment: cart.pendingPayment ?? null,
            checkedAt: Date.now(),
            quoteFailed: false,
          };
        }),

      itemCount: () => {
        const { totals, lines } = get();
        if (totals) return totals.totalQty;
        return lines.reduce((sum, line) => sum + line.quantity, 0);
      },

      subtotal: () => get().totals?.subtotal ?? null,
    }),
    {
      name: "sa-cart-v2",
      // One bag per market (QA-17): the market in the address (`/~KSA`), else the chosen one.
      storage: createJSONStorage(() => marketScopedStorage(currentCartMarket)),
      partialize: (state) => ({
        lines: state.lines,
        closedLoweredNotes: state.closedLoweredNotes,
        linesLanguage: state.linesLanguage,
        quoted: state.quoted,
      }),
    },
  ),
);
