"use client";

/**
 * The shared pages' Meta Pixel events (`metaPixel.ts`). Each hook sends once per product, checkout,
 * search or order, and again only for another one; it waits for marketing consent, so a shopper who
 * allows it while on the page is counted from there.
 */
import { useEffect, useRef } from "react";
import { useConsentFor } from "@/lib/consent/useConsent";
import { metaInitiateCheckout, metaPurchase, metaSearch, metaViewContent, type MetaItem } from "./metaPixel";

function useOnce(key: string | null | undefined, send: () => boolean): void {
  const marketing = useConsentFor("marketing");
  const sent = useRef<string | null>(null);
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  useEffect(() => {
    if (!marketing || !key || sent.current === key) return;
    if (latest.current()) sent.current = key;
  }, [marketing, key]);
}

export function useMetaViewContent(
  product: { sku?: string | null; price?: number | null; currency?: string | null } | null | undefined,
): void {
  useOnce(product?.sku, () =>
    metaViewContent({ sku: product?.sku, unitPrice: product?.price }, product?.currency),
  );
}

/** `term` null: no results are showing. */
export function useMetaSearch(term: string | null): void {
  useOnce(term, () => metaSearch(term ?? ""));
}

export function useMetaInitiateCheckout(
  checkout:
    | {
        id: string;
        items: { sku: string | null; quantity: string | null; unitPriceEstimate: string | null }[];
        total: string | null | undefined;
        currency: string | null | undefined;
      }
    | null,
): void {
  useOnce(checkout?.id, () =>
    metaInitiateCheckout(
      (checkout?.items ?? []).map(
        (item): MetaItem => ({ sku: item.sku, quantity: Number.parseInt(item.quantity ?? "", 10) || 1 }),
      ),
      checkout?.total == null ? null : Number(checkout.total),
      checkout?.currency,
    ),
  );
}

/** Orders already reported from this browser (removed when marketing cookies are refused). */
export const META_PURCHASES_KEY = "sa_meta_purchases";
/** An older order is a shopper looking it up again, not a new sale. */
const PURCHASE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function reportedOrders(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(META_PURCHASES_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** `order` null: not confirmed (still pending, failed, cancelled or refunded). */
export function useMetaPurchase(
  order:
    | {
        orderId: string;
        createdAt: string;
        currency: string;
        totals: { total: string };
        lines: { sku: string; quantity: string }[];
      }
    | null,
): void {
  useOnce(order?.orderId, () => {
    if (!order) return false;
    const age = Date.now() - Date.parse(order.createdAt);
    const reported = reportedOrders();
    if (!(age < PURCHASE_MAX_AGE_MS) || reported.includes(order.orderId)) return false;
    const sent = metaPurchase(
      order.orderId,
      order.lines.map((line) => ({ sku: line.sku, quantity: Number.parseInt(line.quantity, 10) || 1 })),
      Number(order.totals.total),
      order.currency,
    );
    if (sent) {
      try {
        window.localStorage.setItem(META_PURCHASES_KEY, JSON.stringify([...reported, order.orderId].slice(-20)));
      } catch {
        // storage blocked: the event id still lets Meta drop a repeat
      }
    }
    return sent;
  });
}
