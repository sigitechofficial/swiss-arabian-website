"use client";

import { useMemo } from "react";
import { useMarket } from "@/providers/MarketProvider";
import { destinationCountries, startingCountry } from "../utils/destinationCountries";
import { readVisitorCountry } from "../utils/zoneCookie";
import { useStorefrontMarkets } from "./useStorefrontMarkets";

/**
 * The selected market's destination countries (null: a one-country market) and the country its
 * address and phone fields start on (see destinationCountries.ts).
 */
export function useDestinationCountries(): {
  destinations: string[] | null;
  startCountry: string | null;
  /** The market's delivery is loaded: until then "a one-country market" is only a guess. */
  deliveryKnown: boolean;
} {
  const { marketId, catalogContext } = useMarket();
  const { data } = useStorefrontMarkets();
  const zone = marketId?.trim() ?? "";
  const market = zone ? data?.markets.find((m) => m.zoneCode === zone) : undefined;
  const deliveryKnown = Boolean(market);
  const deliveryCountries = market?.delivery?.countryCodes;
  const marketCountry = catalogContext?.countryCode ?? null;
  return useMemo(() => {
    const destinations = destinationCountries(deliveryCountries, marketCountry);
    return {
      destinations,
      deliveryKnown,
      startCountry: startingCountry({ destinations, marketCountry, visitorCountry: readVisitorCountry() }),
    };
  }, [deliveryCountries, deliveryKnown, marketCountry]);
}
