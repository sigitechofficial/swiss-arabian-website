import { useCartStore } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";
import { getActiveCart } from "./cart.service";
import { isCurrentMarketCart, marketOfCart } from "../utils/cartMarket";
import { storeCartId } from "../utils/guestToken";

/**
 * Takes in a cart the server sent: its id is saved under its own market, and it becomes the bag
 * on screen only when it is this page's market's (QA-17: a UAE reply that landed after "Switch to
 * KSA" was saved and shown as the KSA bag). Returns whether it is now the bag on screen.
 */
export function applyServerCart(cart: ApiCart): boolean {
  storeCartId(cart.cartId, marketOfCart(cart));
  if (!isCurrentMarketCart(cart)) return false;
  useCartStore.getState().setCartFromApi(cart);
  return true;
}

/**
 * The bag after an order (UAE-G1235): what the server now holds for this shopper. A placed
 * order's cart is closed, so the server answers with a new empty bag. A bag still held for this
 * very order (its payment, or a cash-on-delivery authorisation, not recorded yet) is that order's
 * lines, not the shopper's bag: the bag shows empty, and the server keeps the hold (checkout reads
 * it again, `useResumeHeldBag`). The confirmation page asks once the order is known, whichever way
 * the shopper paid, so the bag icon never counts what was just ordered. When that payment
 * failed nothing was ordered: the bag stays on screen (owner, Azure dev 2026-12-23: it read empty, then
 * came back). Nothing changes when the server cannot be asked.
 */
export async function takeBagFromServer(orderId: string, paymentFailed = false): Promise<boolean> {
  try {
    const cart = await getActiveCart();
    if (!paymentFailed && cart.pendingPayment?.orderId === orderId) {
      if (isCurrentMarketCart(cart)) useCartStore.getState().clear();
      return true;
    }
    return applyServerCart(cart);
  } catch {
    return false;
  }
}
