import { useCartStore } from "@/stores/useCartStore";
import type { ApiCart } from "../types/cart";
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
