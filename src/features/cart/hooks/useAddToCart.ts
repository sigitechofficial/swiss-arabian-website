"use client";

import { toast } from "@/components/ui/Toaster";
import { toastApiError } from "@/lib/api/toastApiError";
import { firstCurrencyCode } from "@/lib/format/money";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { addItemOptimisticOutcome, type CartAddOutcome } from "../api/optimisticCart";
import { bagLocked, bagLockedError } from "../utils/bagLock";
import { cartLineForProduct, fullLineMessage, lineRoom } from "../utils/lineLimit";
import { useMarketLineLimit } from "@/features/markets/hooks/useMarketLineLimit";

export type AddToCartInput = {
  sku?: string;
  variantId?: string;
  quantity?: number;
  /** Shown in the bag straight away, before the server cart comes back. */
  slug?: string;
  title?: string;
  imageUrl?: string | null;
  price?: number | null;
  /** The price's currency (the product's, as the catalogue sent it); null when it is not known. */
  currency: string | null;
  sizeLabel?: string;
};

export function useAddToCart() {
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const syncing = useCartStore((s) => s.syncing);
  const marketLineLimit = useMarketLineLimit();

  return {
    /** The API sync is still running — the bag already shows the change. */
    isPending: syncing,
    /**
     * Resolves immediately: the line is added locally and an "Added to your bag" message with a
     * "View bag" button is shown. The bag itself stays closed so shoppers can keep browsing; if it
     * is already open, the new line simply appears in it. `confirmed` resolves later with the
     * server's answer (false: the item is not in the cart and the line was taken back), for a caller
     * that must not claim success before it is true, such as the shopping assistant. `outcome` says
     * whether the cart refused the item or the add failed (UAE-G248).
     */
    addToCart: async (
      opts: AddToCartInput,
    ): Promise<{ confirmed: Promise<boolean>; outcome: Promise<CartAddOutcome> }> => {
      const quantity = opts.quantity ?? 1;
      // Said before anything else: "Added to bag" must not show for an item that is not.
      if (bagLocked()) {
        toastApiError(bagLockedError());
        return { confirmed: Promise.resolve(false), outcome: Promise.resolve("FAILED") };
      }
      // The product's own currency, else the selected market's. Never a default currency: with
      // neither, the bag waits for the server's line (which names its currency) instead.
      const currency = firstCurrencyCode(
        opts.currency,
        useUiStore.getState().catalogContext?.currencyCode,
      );

      // Every Add on both sites comes through here: a line already at its limit is not sent at
      // all, and the shopper is told why at once (owner, 2026-12-21: taps kept going until the bag
      // refused). The limit is the line's own from the bag's last answer (the market's per-line
      // limit, or its stock when lower), else the market's per-line limit: a line the bag has not
      // answered for yet (quick taps on a new product) is held to it too, so the bag count never
      // runs past it and drops back (owner, 2026-12-22).
      const line = cartLineForProduct(useCartStore.getState().lines, opts);
      const room = lineRoom(line, marketLineLimit());
      if (room.limit != null && room.inBag + quantity > room.limit) {
        toast(fullLineMessage({ maxQuantity: room.limit, limitedBy: room.limitedBy }, pageTranslator()), "error");
        return { confirmed: Promise.resolve(false), outcome: Promise.resolve("REFUSED") };
      }

      let outcome: Promise<CartAddOutcome> = Promise.resolve("ADDED");
      if (opts.sku || opts.variantId) {
        outcome = addItemOptimisticOutcome({
          sku: opts.sku,
          variantId: opts.variantId,
          quantity,
          line: {
            slug: opts.slug ?? "",
            title: opts.title ?? "",
            imageUrl: opts.imageUrl ?? undefined,
            unitPrice: opts.price ?? 0,
            currency,
            sizeLabel: opts.sizeLabel,
          },
        });
      } else {
        // Only a product the store can sell (a live SKU or variant) goes in the bag: never a
        // browser-only line that checkout would drop, never a made-up size (UAE-G219).
        toast(pageTranslator()("error.productNotPurchasable"), "error");
        return { confirmed: Promise.resolve(false), outcome: Promise.resolve("REFUSED") };
      }
      const confirmed = outcome.then((o) => o === "ADDED");

      if (useUiStore.getState().cartOpen) return { confirmed, outcome };
      const t = pageTranslator();
      toast(t("cart.added"), "success", { label: t("cart.drawer.viewBag"), onClick: () => setCartOpen(true) });
      return { confirmed, outcome };
    },
  };
}
