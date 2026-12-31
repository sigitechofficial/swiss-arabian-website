"use client";

import { useEffect } from "react";
import { useCartStore } from "@/stores/useCartStore";
import { applyServerCart } from "../api/applyServerCart";
import { getActiveCart } from "../api/cart.service";
import { BAG_CHECK_FRESH_MS } from "../constants/bagFreshness";
import type { ApiCart } from "../types/cart";

/**
 * Checkout prices its own session and reads the bag itself, also while a payment window is open: a new
 * bag here would race it. Only the items left out of the order are looked at (`dropGoneHeldLines`).
 */
const CHECKOUT_PATH = /\/checkout(\/|$)/;

/** A held item removed in another tab leaves this one too (828). Lines, prices and the session stay as they are. */
function dropGoneHeldLines(cart: ApiCart) {
  const inBag = new Set([...cart.items, ...(cart.unavailableItems ?? [])].map((item) => item.cartItemId));
  const { cartId, unavailableLines } = useCartStore.getState();
  if (cartId !== cart.cartId) return;
  const left = unavailableLines.filter((line) => !line.cartItemId || inBag.has(line.cartItemId));
  if (left.length < unavailableLines.length) useCartStore.setState({ unavailableLines: left });
}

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
      const { cartId, lines, unavailableLines, checkedAt, syncing } = useCartStore.getState();
      if (CHECKOUT_PATH.test(window.location.pathname)) {
        if (!cartId || unavailableLines.length === 0) return;
        reading = true;
        void getActiveCart(cartId)
          .then(dropGoneHeldLines)
          .catch(() => {
            // The notice stays; the next return or page reads the bag again.
          })
          .finally(() => {
            reading = false;
          });
        return;
      }
      // No `checkedAt`: the page load's own read is still on its way.
      if (!cartId || (lines.length === 0 && unavailableLines.length === 0) || syncing || checkedAt == null) return;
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
