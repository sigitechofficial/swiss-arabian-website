import { matchCountryRegion, type CountryRegionSet } from "@/features/account/utils/addressRegions";
import type { CheckoutSavedAddressFields } from "../types/checkout";
import type { AddressFields } from "./addressSnapshot";

/**
 * A checkout field the shopper has put the cursor in. The form fills itself from the profile
 * and from the address last given for this bag, which can arrive a moment after the page
 * shows; a field the shopper is already in is never filled (their typing would be added to
 * the filled text: "Qa Journey ThreeQa Journey Three").
 */
export type TouchedField = "email" | `shipping.${keyof AddressFields}` | "billing";

const SHIPPING_FIELD_NAMES: Record<string, keyof AddressFields> = {
  delName: "fullName",
  delPhone: "phone",
  delAddr1: "address1",
  delAddr2: "address2",
  delCity: "city",
  delEmirate: "emirate",
  delPostal: "postalCode",
};

/** The checkout form's field (`name` attribute) as a touched field; null for anything else. */
export function touchedFieldFor(name: string | null | undefined): TouchedField | null {
  if (!name) return null;
  if (name === "email") return "email";
  const shipping = SHIPPING_FIELD_NAMES[name];
  if (shipping) return `shipping.${shipping}`;
  // Any bill-to field, or the "same as delivery" box: the shopper is handling the bill-to address.
  if (name.startsWith("bill")) return "billing";
  return null;
}

const ADDRESS_KEYS: (keyof AddressFields)[] = [
  "fullName",
  "phone",
  "address1",
  "address2",
  "city",
  "emirate",
  "postalCode",
];

/**
 * `prev` with `source` filled in, field by field, except where the shopper is. `replace`:
 * the source wins over a value the form filled earlier (the address typed for this bag beats
 * the profile's); without it only empty fields are filled.
 */
export function fillAddress(
  prev: AddressFields,
  source: Partial<AddressFields>,
  isTouched: (field: keyof AddressFields) => boolean,
  { replace = false }: { replace?: boolean } = {},
): AddressFields {
  const next: AddressFields = { ...prev };
  for (const key of ADDRESS_KEYS) {
    if (isTouched(key)) continue;
    const value = source[key]?.trim() ?? "";
    if (!value) continue;
    if (replace || !prev[key]) next[key] = value;
  }
  return next;
}

/** A saved checkout address as form fields; the region is matched to the market's list. */
export function savedAddressFields(
  saved: CheckoutSavedAddressFields | null | undefined,
  regionSet: CountryRegionSet | null,
): Partial<AddressFields> {
  if (!saved) return {};
  return {
    fullName: saved.fullName ?? "",
    phone: saved.phone ?? "",
    address1: saved.address1 ?? "",
    address2: saved.address2 ?? "",
    city: saved.city ?? "",
    emirate: saved.province ? matchCountryRegion(regionSet, saved.province) : "",
    postalCode: saved.postalCode ?? "",
  };
}
