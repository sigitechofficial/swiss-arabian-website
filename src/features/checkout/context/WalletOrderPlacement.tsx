"use client";

import { createContext, useContext } from "react";

/** The checkout page's form (both brands). */
export const CHECKOUT_FORM_ID = "checkout-form";

/**
 * Places the order for a payment the shopper already confirmed in Apple Pay / Google Pay (Stripe)
 * and resolves with the order to pay, or null when no order was placed (a missing field, a price
 * or stock change, an error: the checkout page shows why).
 */
export type PlaceWalletOrder = () => Promise<string | null>;

const WalletOrderPlacementContext = createContext<PlaceWalletOrder | null>(null);

/**
 * Given by each brand's checkout page to the wallet button inside it: the wallet asks the checkout
 * directly for the order (Azure dev 2026-12-14: placing it by clicking the form from code and
 * waiting for page events lost the order to the card form's checks).
 */
export const WalletOrderPlacementProvider = WalletOrderPlacementContext.Provider;

export function useWalletOrderPlacement(): PlaceWalletOrder | null {
  return useContext(WalletOrderPlacementContext);
}
