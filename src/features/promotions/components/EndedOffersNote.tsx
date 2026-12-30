"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useCartStore } from "@/stores/useCartStore";
import { shopperLabel } from "../utils/shopperLabel";

/**
 * Says which offer the shop stopped while the bag stayed the same, so a higher total is never
 * unexplained. In the words checkout uses for the same thing. Shown until the bag changes or
 * the page is loaded again.
 */
export function EndedOffersNote({ className }: { className: string }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const ended = useCartStore((s) => s.offersEnded);
  if (!ended.length) return null;
  return (
    <div className={className} role="status" data-offers-ended="">
      {ended.map((offer) => (
        <p className="m-0" key={offer.code}>
          {t("checkout.orderChanged.offerEnded", { offer: shopperLabel(offer, locale) || offer.code || "" })}
        </p>
      ))}
    </div>
  );
}
