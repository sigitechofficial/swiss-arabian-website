"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { createOrResolveCart, getActiveCart } from "@/features/cart/api/cart.service";
import { ApiClientError } from "@/lib/api/apiError";
import { hasStoredSession } from "@/lib/auth/token";
import { useBagRefreshOnReturn } from "@/features/cart/hooks/useBagRefreshOnReturn";
import { applyServerCart } from "@/features/cart/api/applyServerCart";
import {
  getStoredCartId,
  readGuestToken,
  clearCartId,
  clearGuestToken,
} from "@/features/cart/utils/guestToken";

export function CartSessionProvider({ children }: { children: ReactNode }) {
  useBagRefreshOnReturn();
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const user = useAuthStore((s) => s.user);
  const setCartId = useCartStore((s) => s.setCartId);
  const clear = useCartStore((s) => s.clear);
  // This page's market, once settled. The market remembered from the last visit is known first
  // and may be another one (the page is `/~KSA`, the last visit was UAE): restoring then asked
  // for the UAE bag and saved it as the KSA bag (QA-17). Every cart call carries this market.
  const marketConfirmed = useUiStore((s) => s.marketResolution === "confirmed");

  const stateRef = useRef<{
    restored: boolean;
    prevUserId: string | null;
  }>({ restored: false, prevUserId: null });

  useEffect(() => {
    if (!bootstrapped) return;

    const { restored, prevUserId } = stateRef.current;
    const currUserId = user?.id ?? null;

    // Carts are per market: the API answers 400 without one. Wait until this
    // page's market is confirmed (MarketProvider, a moment after load).
    if (!restored && !marketConfirmed) return;

    if (!restored) {
      stateRef.current.restored = true;
      stateRef.current.prevUserId = currUserId;

      const cartId = getStoredCartId();

      if (currUserId) {
        void createOrResolveCart({ cartId })
          .then((cart) => {
            applyServerCart(cart);
            clearGuestToken();
          })
          .catch(() => {
            // Soft failure — local lines remain from Zustand persist.
          });
      } else if (hasStoredSession()) {
        // Signed in, but the server couldn't confirm it just now: this bag is
        // the account's. Leave it as it is; the next page load signs in again.
      } else if (cartId || readGuestToken()) {
        // A guest's cart for this market (by cart id, else by guest token).
        void getActiveCart(cartId)
          .then((cart) => {
            applyServerCart(cart);
          })
          .catch((error: unknown) => {
            // Forget the id only when the cart is really gone; a server that
            // is briefly down must not lose the shopper's cart.
            if (!(error instanceof ApiClientError)) return;
            if (error.status === 404) {
              clearCartId();
              return;
            }
            // Not this visitor's cart: it belongs to an account whose session
            // ended (signed out elsewhere, expired). Its lines are the
            // account's, not the guest's: start a fresh guest bag instead of
            // failing every add with "access denied".
            if (error.status === 403) {
              clear();
              setCartId(null);
              clearCartId();
            }
          });
      }

      return;
    }

    if (currUserId === prevUserId) return;
    stateRef.current.prevUserId = currUserId;

    if (currUserId && !prevUserId) {
      const cartId = getStoredCartId();
      void createOrResolveCart({ cartId })
        .then((cart) => {
          applyServerCart(cart);
          clearGuestToken();
        })
        .catch(() => {
          // Non-critical — user can still browse.
        });
    } else if (!currUserId && prevUserId) {
      clear();
      setCartId(null);
      clearCartId();
    }
  }, [bootstrapped, user, marketConfirmed, setCartId, clear]);

  return children;
}
