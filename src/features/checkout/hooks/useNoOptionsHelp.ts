"use client";

import { useSupportContact } from "@/features/support/hooks/useSupportContact";
import { useDestinationCountries } from "@/features/markets/hooks/useDestinationCountries";

/**
 * The next steps checkout offers when the market has no delivery or payment option for this order
 * (UAE-G824), one rule for both brands (D143): the market's customer-care channels, its contact
 * page, and, in a market that delivers to several countries, the hint to try another country.
 * Sapil said one sentence and stopped there.
 */
export function useNoOptionsHelp() {
  const otherCountry = (useDestinationCountries().destinations?.length ?? 0) > 1;
  const contact = useSupportContact();
  return { otherCountry, contact, contactHref: "/contact" as const };
}
