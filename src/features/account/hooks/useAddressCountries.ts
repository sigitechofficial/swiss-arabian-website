"use client";

import { useMemo } from "react";
import { getCountries } from "libphonenumber-js";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useStorefrontMarkets } from "@/features/markets/hooks/useStorefrontMarkets";
import { useMarket } from "@/providers/MarketProvider";
import { countryLabel } from "../utils/addressDisplay";

export type AddressCountryOption = { code: string; name: string };

/**
 * The countries an address can be in, from the backend, never a list in code:
 * - the selected market's delivery countries (its delivery methods' lists, admin Market → Shipping);
 * - else the countries of the markets the brand sells in (`/storefront/markets`), in their order;
 * - plus `keep` (a saved address's own country, so editing it never drops it).
 * Names are the page language's (`Intl`).
 */
export function addressCountryOptions(input: {
  deliveryCountries?: ReadonlyArray<string> | null;
  marketCountries: ReadonlyArray<string | null | undefined>;
  keep?: string | null;
  locale: string;
}): AddressCountryOption[] {
  const known = getCountries() as string[];
  const codes: string[] = [];
  const add = (raw: string | null | undefined) => {
    const code = raw?.trim().toUpperCase();
    if (code && known.includes(code) && !codes.includes(code)) codes.push(code);
  };
  const delivery = input.deliveryCountries ?? [];
  (delivery.length ? delivery : input.marketCountries).forEach(add);
  add(input.keep);
  return codes.map((code) => ({ code, name: countryLabel(code, input.locale) }));
}

export function useAddressCountries(keep?: string | null): {
  options: AddressCountryOption[];
  /** The selected market's country: a new address starts on it ("" while unknown). */
  marketCountry: string;
} {
  const { marketId, regionOptions, catalogContext } = useMarket();
  const markets = useStorefrontMarkets().data?.markets;
  const locale = useShopLocale();
  const deliveryCountries = markets?.find((market) => market.zoneCode === marketId)?.delivery?.countryCodes;
  const options = useMemo(
    () =>
      addressCountryOptions({
        deliveryCountries,
        marketCountries: regionOptions.map((region) => region.countryCode),
        keep,
        locale,
      }),
    [deliveryCountries, regionOptions, keep, locale],
  );
  return { options, marketCountry: catalogContext?.countryCode?.trim().toUpperCase() ?? "" };
}
