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
 * The bag after an order (UAE-G1235): what the server now holds for this shopper. A paid order's
 * cart is closed, so the server answers with a new empty bag; an order still waiting for its
 * payment holds the bag (read-only) until it is paid or released. The confirmation page asks once
 * the order is known, whichever way the shopper paid (card form on the page, wallet, a provider's
 * page, cash on delivery), so the bag icon never still counts what was just ordered. Nothing changes
 * when the server cannot be asked.
 */
export async function takeBagFromServer(): Promise<boolean> {
  try {
    return applyServerCart(await getActiveCart());
  } catch {
    return false;
  }
}
