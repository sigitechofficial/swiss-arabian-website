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

/**
 * The checkout's own fields, for Apple Pay / Google Pay (owner, 2026-12-21). Stripe's Checkout
 * Sessions wallet button cannot be stopped once tapped, so while a required field is empty the
 * button is covered (`WalletFieldsGate`): a tap marks the fields and focuses the first one instead
 * of opening the wallet sheet. Before, the shopper confirmed in the wallet (Face ID) first and only
 * then learnt that, say, Nationality was empty, from a "Payment failed" sheet.
 * - `isComplete`: every required field is filled (marks nothing; read as the shopper types).
 * - `check`: the Pay button's checks: marks what is missing and focuses the first one.
 */
export type WalletFieldsCheck = { isComplete: () => boolean; check: () => boolean };

const WalletFieldsCheckContext = createContext<WalletFieldsCheck | null>(null);

/** Given by each brand's checkout page, next to `WalletOrderPlacementProvider`. */
export const WalletFieldsCheckProvider = WalletFieldsCheckContext.Provider;

export function useWalletFieldsCheck(): WalletFieldsCheck | null {
  return useContext(WalletFieldsCheckContext);
}
