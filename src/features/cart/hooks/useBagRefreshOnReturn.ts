"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/useCartStore";
import { applyServerCart } from "../api/applyServerCart";
import { getActiveCart } from "../api/cart.service";
import { BAG_CHECK_FRESH_MS } from "../constants/bagFreshness";

/** Checkout prices its own session and reads the bag itself; a read here would race it. */
const CHECKOUT_PATH = /\/checkout(\/|$)/;

/**
 * Reads the bag again when the shopper comes back to the tab, so a delivery fee, free-delivery
 * amount or offer changed meanwhile shows. The offers and the free-delivery bar follow the bag's
 * quote (`useApplicablePromotions`), so the bar and the delivery row always come from one reading.
 */
export function useBagRefreshOnReturn() {
  useEffect(() => {
    let reading = false;
    const onVisible = () => {
      if (document.visibilityState !== "visible" || reading) return;
      if (CHECKOUT_PATH.test(window.location.pathname)) return;
      const { cartId, lines, checkedAt, syncing } = useCartStore.getState();
      // No `checkedAt`: the page load's own read is still on its way.
      if (!cartId || lines.length === 0 || syncing || checkedAt == null) return;
      if (Date.now() - checkedAt < BAG_CHECK_FRESH_MS) return;
      reading = true;
      void getActiveCart(cartId)
        .then((cart) => {
          // The shopper changed the bag meanwhile: that answer is newer than this one.
          const now = useCartStore.getState();
          if (now.syncing || now.cartId !== cartId || now.checkedAt !== checkedAt) return;
          applyServerCart(cart);
        })
        .catch(() => {
          // The bag on screen stays; the next change, page or return reads it again.
        })
        .finally(() => {
          reading = false;
        });
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
}
