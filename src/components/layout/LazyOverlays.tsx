"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useUiStore } from "@/stores/useUiStore";

const loadCart = () => import("@/features/cart/components/CartSideSheet").then((m) => m.CartSideSheet);
const loadSearch = () => import("./SearchOverlay").then((m) => m.SearchOverlay);

const CartSideSheet = dynamic(loadCart, { ssr: false });
const SearchOverlay = dynamic(loadSearch, { ssr: false });

/**
 * The bag drawer and the search overlay, loaded the first time they open (UAE-G840): every page
 * used to ship them in its first JavaScript. Once opened they stay mounted (their closing
 * animation and state work as before). They are fetched in the background once the page is idle,
 * so the first tap does not wait for the network.
 */
export function LazyOverlays() {
  const cartOpen = useUiStore((s) => s.cartOpen);
  const searchOpen = useUiStore((s) => s.searchOpen);
  const [cartWanted, setCartWanted] = useState(cartOpen);
  const [searchWanted, setSearchWanted] = useState(searchOpen);
  // Adjusted during render (React's pattern for state that follows a value), not in an effect.
  if (cartOpen && !cartWanted) setCartWanted(true);
  if (searchOpen && !searchWanted) setSearchWanted(true);

  useEffect(() => {
    const warm = () => {
      void loadCart();
      void loadSearch();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(warm, { timeout: 6000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(warm, 3000);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <>
      {cartWanted ? <CartSideSheet /> : null}
      {searchWanted ? <SearchOverlay /> : null}
    </>
  );
}
