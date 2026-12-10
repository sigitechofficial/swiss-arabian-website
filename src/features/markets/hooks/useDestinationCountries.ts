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
export function useDestinationCountries(): { destinations: string[] | null; startCountry: string | null } {
  const { marketId, catalogContext } = useMarket();
  const { data } = useStorefrontMarkets();
  const zone = marketId?.trim() ?? "";
  const deliveryCountries = zone ? data?.markets.find((m) => m.zoneCode === zone)?.delivery?.countryCodes : null;
  const marketCountry = catalogContext?.countryCode ?? null;
  return useMemo(() => {
    const destinations = destinationCountries(deliveryCountries, marketCountry);
    return {
      destinations,
      startCountry: startingCountry({ destinations, marketCountry, visitorCountry: readVisitorCountry() }),
    };
  }, [deliveryCountries, marketCountry]);
}
