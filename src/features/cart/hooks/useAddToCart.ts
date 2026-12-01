"use client";

import { toast } from "@/components/ui/Toaster";
import { firstCurrencyCode } from "@/lib/format/money";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { useCartStore } from "@/stores/useCartStore";
import { useUiStore } from "@/stores/useUiStore";
import { addItemOptimistic } from "../api/optimisticCart";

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
  const addLocalLine = useCartStore((s) => s.addLine);
  const syncing = useCartStore((s) => s.syncing);

  return {
    /** The API sync is still running — the bag already shows the change. */
    isPending: syncing,
    /**
     * Resolves immediately: the line is added locally and an "Added to your bag" message with a
     * "View bag" button is shown. The bag itself stays closed so shoppers can keep browsing; if it
     * is already open, the new line simply appears in it. `confirmed` resolves later with the
     * server's answer (false: the cart refused the item and the line was taken back), for a caller
     * that must not claim success before it is true, such as the shopping assistant.
     */
    addToCart: async (opts: AddToCartInput): Promise<{ confirmed: Promise<boolean> }> => {
      const quantity = opts.quantity ?? 1;
      // The product's own currency, else the selected market's. Never a default currency: with
      // neither, the bag waits for the server's line (which names its currency) instead.
      const currency = firstCurrencyCode(
        opts.currency,
        useUiStore.getState().catalogContext?.currencyCode,
      );

      let confirmed: Promise<boolean> = Promise.resolve(true);
      if (opts.sku || opts.variantId) {
        confirmed = addItemOptimistic({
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
      } else if (opts.slug && opts.title) {
        // No live backend variant for this product yet — kept client-side
        // only (persisted, shown in the drawer/bag page), never synced.
        // Without a currency its price cannot be shown, so it is not added.
        if (!currency) {
          toast(pageTranslator()("error.productNotPurchasable"), "error");
          return { confirmed: Promise.resolve(false) };
        }
        addLocalLine({
          variantId: opts.slug,
          slug: opts.slug,
          title: opts.title,
          imageUrl: opts.imageUrl ?? undefined,
          unitPrice: opts.price ?? 0,
          currency,
          quantity,
          sizeLabel: opts.sizeLabel ?? "Extrait de Parfum · 50 ml",
        });
      }

      if (useUiStore.getState().cartOpen) return { confirmed };
      const t = pageTranslator();
      toast(t("cart.added"), "success", { label: t("cart.drawer.viewBag"), onClick: () => setCartOpen(true) });
      return { confirmed };
    },
  };
}
