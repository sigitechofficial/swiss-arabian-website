import { isValidMobile } from "@/components/ui/phone/usePhoneNumberField";
import type { CountryRegionSet } from "@/features/account/utils/addressRegions";
import type { AddressFields } from "./addressSnapshot";

/** The shortest text the forms take for a street. */
export const STREET_MIN_LENGTH = 3;

/**
 * Whether a country's address form requires a city: the classic form does, an own format only where it
 * asks for a city or an area (stored as the city). The backend's formatRequiresCity.
 */
export function addressNeedsCity(regionSet: CountryRegionSet | null | undefined): boolean {
  const format = regionSet?.format;
  return !format || format.some((field) => field.required && (field.key === "city" || field.key === "area"));
}

/**
 * A saved address the delivery form would not accept as it is (point 785). Its summary has no field
 * to correct it in, so such an address opens the form's fields instead. The same parts the form
 * requires; what a market asks for on top (company, second line, postcode) is asked for under the summary.
 */
export function savedAddressIncomplete(address: AddressFields, regionSet: CountryRegionSet | null | undefined): boolean {
  return (
    !address.fullName.trim() ||
    !isValidMobile(address.phone) ||
    address.address1.trim().length < STREET_MIN_LENGTH ||
    (addressNeedsCity(regionSet) && !address.city.trim()) ||
    Boolean(regionSet && !regionSet.regions.includes(address.emirate))
  );
}
