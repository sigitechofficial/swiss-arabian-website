"use client";

/**
 * The shared pages' events: the ad pixels (`adEvents.ts`: Meta, TikTok, Snap) and Google (`googleEvents.ts`).
 * Each hook sends once per product, checkout, search or order, and again only for another one. The pixels
 * wait for the marketing choice and Google for the analytics choice, so a shopper who allows one while on
 * the page is counted from there.
 */
import { useEffect, useRef } from "react";
import type { ConsentCategory } from "@/lib/consent/consent";
import { useConsentFor } from "@/lib/consent/useConsent";
import { adInitiateCheckout, adPurchase, adSearch, adViewContent } from "./adEvents";
import {
  googleBeginCheckout,
  googlePurchase,
  googleSearch,
  googleViewCart,
  googleViewItem,
  type GoogleItem,
} from "./googleEvents";

function useOnce(key: string | null | undefined, category: ConsentCategory, send: () => boolean): void {
  const allowed = useConsentFor(category);
  const sent = useRef<string | null>(null);
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  useEffect(() => {
    if (!allowed || !key || sent.current === key) return;
    if (latest.current()) sent.current = key;
  }, [allowed, key]);
}

export function useAdViewContent(
  product:
    | { sku?: string | null; name?: string | null; price?: number | null; currency?: string | null }
    | null
    | undefined,
): void {
  const item = { sku: product?.sku, name: product?.name, unitPrice: product?.price };
  useOnce(product?.sku, "marketing", () => adViewContent(item, product?.currency));
  useOnce(product?.sku, "analytics", () => googleViewItem(item, product?.currency));
}

/** `term` null: no results are showing. */
export function useAdSearch(term: string | null): void {
  useOnce(term, "marketing", () => adSearch(term ?? ""));
  useOnce(term, "analytics", () => googleSearch(term ?? ""));
}

type CheckoutLine = {
  sku: string | null;
  productName?: string | null;
  quantity: string | null;
  unitPriceEstimate: string | null;
};

/** The checkout's lines as the events' items. */
export function checkoutItems(lines: CheckoutLine[]): GoogleItem[] {
  return lines.map((line) => ({
    sku: line.sku,
    name: line.productName,
    quantity: Number.parseInt(line.quantity ?? "", 10) || 1,
    unitPrice: line.unitPriceEstimate == null ? null : Number(line.unitPriceEstimate),
  }));
}

/** The bag page with the server's prices on it. `bag` null: empty, or still being priced. */
export function useGoogleViewCart(
  bag: { id: string; items: GoogleItem[]; total: number; currency: string; coupons: string[] } | null,
): void {
  useOnce(bag?.id, "analytics", () =>
    bag ? googleViewCart(bag.items, { value: bag.total, currency: bag.currency, coupons: bag.coupons }) : false,
  );
}

export function useAdInitiateCheckout(
  checkout:
    | {
        id: string;
        items: CheckoutLine[];
        total: string | null | undefined;
        currency: string | null | undefined;
        coupons?: string[];
      }
    | null,
): void {
  const items = () => checkoutItems(checkout?.items ?? []);
  const total = checkout?.total == null ? null : Number(checkout.total);
  useOnce(checkout?.id, "marketing", () => adInitiateCheckout(items(), total, checkout?.currency));
  useOnce(checkout?.id, "analytics", () => 
    googleBeginCheckout(items(), { value: total, currency: checkout?.currency, coupons: checkout?.coupons }),
  );
}

/** Orders already reported from this browser (each list is removed when its cookies are refused). */
export const AD_PURCHASES_KEY = "sa_ad_purchases";
export const GOOGLE_PURCHASES_KEY = "sa_ga_purchases";
/** An older order is a shopper looking it up again, not a new sale. */
const PURCHASE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function reportedOrders(key: string): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Reports a new order once from this browser, however often its page is opened. */
function reportOrder(key: string, orderId: string, createdAt: string, send: () => boolean): boolean {
  const reported = reportedOrders(key);
  if (!(Date.now() - Date.parse(createdAt) < PURCHASE_MAX_AGE_MS) || reported.includes(orderId)) return false;
  const sent = send();
  if (sent) {
    try {
      window.localStorage.setItem(key, JSON.stringify([...reported, orderId].slice(-20)));
    } catch {
      // storage blocked: the event id still lets the company drop a repeat
    }
  }
  return sent;
}

/** An amount the order states; null when it does not (never 0 by guess). */
const amount = (value: string | null | undefined): number | null =>
  value == null || value.trim() === "" ? null : Number(value);

/** `order` null: not confirmed (still pending, failed, cancelled or refunded). */
export function useAdPurchase(
  order:
    | {
        orderId: string;
        createdAt: string;
        currency: string;
        totals: { total: string; tax?: string | null; shipping?: string | null };
        /** The codes used on the order. */
        coupons?: string[];
        lines: {
          sku: string;
          productName?: string | null;
          quantity: string;
          unitPrice?: string;
          discountedAmount?: string;
        }[];
      }
    | null,
): void {
  /** A line's unit price is what was paid for it, offers taken off. */
  const items = (): GoogleItem[] =>
    (order?.lines ?? []).map((line) => {
      const quantity = Number.parseInt(line.quantity, 10) || 1;
      const paid =
        line.discountedAmount == null ? Number(line.unitPrice ?? "") : Number(line.discountedAmount) / quantity;
      return { sku: line.sku, name: line.productName, quantity, unitPrice: paid > 0 ? paid : null };
    });
  useOnce(order?.orderId, "marketing", () =>
    order
      ? reportOrder(AD_PURCHASES_KEY, order.orderId, order.createdAt, () =>
          adPurchase(order.orderId, items(), Number(order.totals.total), order.currency),
        )
      : false,
  );
  useOnce(order?.orderId, "analytics", () =>
    order
      ? reportOrder(GOOGLE_PURCHASES_KEY, order.orderId, order.createdAt, () =>
          googlePurchase(order.orderId, items(), {
            value: Number(order.totals.total),
            currency: order.currency,
            tax: amount(order.totals.tax),
            shipping: amount(order.totals.shipping),
            coupons: order.coupons,
          }),
        )
      : false,
  );
}
