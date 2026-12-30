"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { mapCatalogProductCards } from "@/features/catalog/api/catalog.service";
import type { ProductSummary } from "@/features/catalog/types/product";
import { storeTrackingProof } from "@/features/tracking/utils/trackingProof";
import { trackOrderAddOnOfferViewed } from "@/lib/analytics/siteEvents";
import { ApiClientError } from "@/lib/api/apiError";
import { addOrderAddOn, getOrderAddOnOffers } from "../api/orders.service";
import type { OrderResponse } from "../types/checkout";
import { checkoutHref } from "../utils/checkoutLocale";
import { checkoutErrorMessage } from "../utils/checkoutIssues";
import { startPayment } from "../utils/startPayment";

export type OrderAddOnFailure = "closed" | "failed" | { message: string };

function newKey(orderId: string, selection: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `add-on-${orderId}-${selection.slice(0, 40)}-${random}`;
}

/** The offer counts as seen with its title on the screen, not with its upper edge alone. */
const SEEN_MARGIN = "0px 0px -64px 0px";

/**
 * Thank-you page offer (UAE-G1467), for every brand: the products this order can still take, how long the offer is
 * open, and adding one. Adding places a linked order with the first order's contact, address, delivery and payment
 * method (it ships with the first one, no delivery fee), then pays it the shop's usual way: a card or pay-later
 * method opens its payment page for the added amount only; cash on delivery goes straight to the new order's page.
 */
export function useOrderAddOn(order: OrderResponse | null | undefined, { enabled }: { enabled: boolean }) {
  const orderId = order?.orderId ?? null;
  // An added order never takes another offer of its own; the server says so too.
  const active = enabled && Boolean(orderId) && !order?.addOnOf;
  const query = useQuery({
    queryKey: ["order-add-on-offers", orderId],
    queryFn: () => getOrderAddOnOffers(orderId as string),
    enabled: active,
    staleTime: 60_000,
    retry: false,
  });
  const data = query.data;
  const products = useMemo<ProductSummary[]>(
    () => (data?.open ? mapCatalogProductCards(data.products, data.currency ?? order?.currency) : []),
    [data, order?.currency],
  );

  // The offer closes on its own: the card goes when the time is up.
  const closesAt = data?.closesAt ? Date.parse(data.closesAt) : NaN;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!Number.isFinite(closesAt)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [closesAt]);
  const minutesLeft = Number.isFinite(closesAt) ? Math.max(0, Math.ceil((closesAt - now) / 60_000)) : null;

  const [adding, setAdding] = useState(false);
  const [failure, setFailure] = useState<OrderAddOnFailure | null>(null);
  // One key per chosen set until it is added: a retry after a lost answer gets the same order back.
  const keys = useRef(new Map<string, string>());

  const add = useCallback(
    async (products: ProductSummary[]) => {
      if (!orderId || adding || products.length === 0) return;
      setAdding(true);
      setFailure(null);
      const selection = products.map((product) => product.id).sort().join(",");
      const key = keys.current.get(selection) ?? newKey(orderId, products.length.toString());
      keys.current.set(selection, key);
      let placedId: string | null = null;
      try {
        const result = await addOrderAddOn(orderId, {
          items: products.map((product) => ({
            productId: product.id,
            ...(product.variantId ? { variantId: product.variantId } : {}),
            quantity: 1,
          })),
          idempotencyKey: key,
        });
        const placed = result.order;
        placedId = placed.orderId;
        const tracking = placed.guestTracking;
        if (placed.orderNumber && tracking?.orderAccessToken && !tracking.previouslyIssued) {
          // A guest opens the new order's tracking page from this device with it (UAE-G716).
          storeTrackingProof(placed.orderNumber, { orderAccessToken: tracking.orderAccessToken });
        }
        await startPayment(
          placed.orderId,
          (href) => window.location.assign(checkoutHref(href)),
          {
            zonePaymentMethodId: result.payment.zonePaymentMethodId,
            paymentMethodId: result.payment.paymentMethodId,
            providerCode: result.payment.providerCode,
          },
        );
      } catch (error) {
        if (placedId) {
          // The order is placed; only its payment could not start. Its own page offers to pay.
          window.location.assign(checkoutHref(`/order-confirmation/${encodeURIComponent(placedId)}`));
          return;
        }
        keys.current.delete(selection);
        setAdding(false);
        if (error instanceof ApiClientError && error.code === "ORDER_ADD_ON_CLOSED") {
          setFailure("closed");
          void query.refetch();
          return;
        }
        const message = checkoutErrorMessage(error);
        setFailure(message ? { message } : "failed");
      }
    },
    [adding, orderId, query],
  );

  const open = Boolean(data?.open) && products.length > 0 && (minutesLeft == null || minutesLeft > 0);

  // Noted once the offer is on the screen, not when it is only on the page further down.
  const [section, setSection] = useState<HTMLElement | null>(null);
  const shown = products.map((product) => product.id).join(",");
  useEffect(() => {
    if (!open || !orderId || !section) return;
    const seen = () => trackOrderAddOnOfferViewed(orderId, shown.split(","));
    if (typeof IntersectionObserver === "undefined") {
      seen();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen();
        observer.disconnect();
      },
      { rootMargin: SEEN_MARGIN },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [open, orderId, shown, section]);

  return {
    /** The offer can be shown. */
    open,
    /** On the offer's section: tells when the shopper has seen it. */
    sectionRef: setSection,
    products,
    minutesLeft,
    /** The chosen products are being added (their payment page opens next). */
    adding,
    failure,
    add,
    dismissFailure: () => setFailure(null),
  };
}
