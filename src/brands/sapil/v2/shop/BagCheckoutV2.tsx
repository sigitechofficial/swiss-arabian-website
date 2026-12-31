"use client";

import { SapilCartPage } from "../../pages/checkout/SapilCartPage";
import { SapilCheckoutPage } from "../../pages/checkout/SapilCheckoutPage";
import { V2ShopFrame } from "./V2ShopFrame";

/**
 * Sapil v2 bag page (Website → Page designs → Bag → Design 2): the shop's one bag page (lines, offers, gifts,
 * free delivery, promo code, points, totals, checkout) inside the v2 frame and in the v2 look (v2Skin.css).
 */
export function BagV2Page() {
  return (
    <V2ShopFrame>
      <div className="sv2k sv2k-page">
        <SapilCartPage />
      </div>
    </V2ShopFrame>
  );
}

/**
 * Sapil v2 checkout (Website → Page designs → Checkout → Design 2): the shop's one checkout (contact, address,
 * delivery, payment methods, instalments, gift cards, store credit, points, questions, order summary) inside the
 * v2 frame's slim checkout header and in the v2 look. Payment screens and returns are unchanged.
 */
export function CheckoutV2Page() {
  return (
    <V2ShopFrame checkout>
      <div className="sv2k sv2k-page">
        <SapilCheckoutPage />
      </div>
    </V2ShopFrame>
  );
}
