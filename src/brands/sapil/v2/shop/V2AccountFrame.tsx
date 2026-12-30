"use client";

import type { ReactNode } from "react";
import { V2ShopFrame } from "./V2ShopFrame";

/**
 * Sapil v2 account pages (Website → Page designs → Account → Design 2; owner 2026-12-30): every /account page's own
 * view and logic (orders, returns, addresses, profile, wishlist, reviews, payments, security…) inside the v2 header
 * and footer, in the v2 look (v2Skin.css `.sv2k`) as the bag and checkout.
 */
export function V2AccountFrame({ children }: { children: ReactNode }) {
  return (
    <V2ShopFrame>
      <div className="sv2k sv2k-page sv2k-account">{children}</div>
    </V2ShopFrame>
  );
}
