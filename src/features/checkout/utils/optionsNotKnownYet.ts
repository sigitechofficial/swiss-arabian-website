import type { CheckoutStatus } from "../hooks/useCheckout";

/**
 * The delivery and payment options are not known yet. `idle` counts: the bag is still being read
 * (an empty bag has its own page), so the options read as loading, never "none available"
 * (owner's local test, 2026-12-23).
 */
export const optionsNotKnownYet = (status: CheckoutStatus): boolean =>
  status === "loading" || status === "idle";
