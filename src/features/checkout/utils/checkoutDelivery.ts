import type { CheckoutStatus } from "../hooks/useCheckout";
import { optionsNotKnownYet } from "./optionsNotKnownYet";

/**
 * What the checkout summary may say about delivery (ST-45, both brands). The quote's delivery is 0
 * while no delivery option priced it, and that is not "Free": with no option for the address it is
 * not available, and until the options are read there is no figure.
 */
export function checkoutDelivery(input: {
  /** The quote's delivery amount; `null` without a quote. */
  quoted: string | number | null | undefined;
  /** How many delivery options the address has. */
  options: number;
  /** The quote was priced with a chosen option. */
  chosen: boolean;
  status: CheckoutStatus;
}): { fee: number | null; unavailable: boolean } {
  const unavailable = input.options === 0 && !optionsNotKnownYet(input.status);
  const priced = !unavailable && input.quoted != null && (input.options > 0 || input.chosen);
  return { fee: priced ? Number(input.quoted) : null, unavailable };
}
