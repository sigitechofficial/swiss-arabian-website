import { normalizeCountryCode } from "@/features/account/utils/addressRegions";

type SavedAddress = { countryCode?: string | null; isDefaultShipping?: boolean };

/**
 * The saved addresses a checkout may offer and fill in (point 780): those in a country it delivers
 * to, the customer's default one first, then in the order given (the backend's, newest first). A
 * customer has one address book for all the brand's markets, so the default can be in a country this
 * market does not deliver to. An address with no country is left out: it can be anywhere. The account's
 * address book shows them all.
 */
export function deliverableAddresses<T extends SavedAddress>(
  addresses: ReadonlyArray<T> | null | undefined,
  countries: ReadonlyArray<string>,
): T[] {
  const fitting = (addresses ?? []).filter((address) => {
    const code = normalizeCountryCode(address.countryCode);
    return Boolean(code) && countries.includes(code);
  });
  return [...fitting.filter((one) => one.isDefaultShipping), ...fitting.filter((one) => !one.isDefaultShipping)];
}
