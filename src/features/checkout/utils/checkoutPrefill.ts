import { matchCountryRegion, type CountryRegionSet, type TownChoice } from "@/features/account/utils/addressRegions";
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
  delFirstName: "fullName",
  delLastName: "fullName",
  delCompany: "company",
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
  // A part of the country's address format is the street line being typed (UAE-G827).
  if (name.startsWith("delPart-")) return "shipping.address1";
  // Any bill-to field, or the "same as delivery" box: the shopper is handling the bill-to address.
  if (name.startsWith("bill")) return "billing";
  return null;
}

const ADDRESS_KEYS: (keyof AddressFields)[] = [
  "fullName",
  "company",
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
    company: saved.company ?? "",
    phone: saved.phone ?? "",
    address1: saved.address1 ?? "",
    address2: saved.address2 ?? "",
    city: saved.city ?? "",
    emirate: saved.province ? matchCountryRegion(regionSet, saved.province) : "",
    postalCode: saved.postalCode ?? "",
  };
}

/** A town chosen in the City field: its region too, unless that is not known. */
export function townFields({ city, region }: TownChoice): Partial<AddressFields> {
  return region === undefined ? { city } : { city, emirate: region };
}

/** The saved-address chooser's "a new address" option (D146). */
export const NEW_ADDRESS_CHOICE = "new";

/** A saved account address as the checkout's delivery fields (D146). */
export function savedAccountAddressFields(
  address: {
    fullName?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    company?: string | null;
    phoneE164?: string | null;
    address1?: string | null;
    address2?: string | null;
    city?: string | null;
    province?: string | null;
    postalCode?: string | null;
  },
  regionSet: CountryRegionSet | null | undefined,
): AddressFields {
  return {
    fullName: address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" "),
    company: address.company || "",
    phone: address.phoneE164 || "",
    address1: address.address1 || "",
    address2: address.address2 || "",
    city: address.city || "",
    emirate: matchCountryRegion(regionSet ?? null, address.province, address.city) || address.province || "",
    postalCode: address.postalCode || "",
  };
}

/** The form holds this saved address (street and city as saved): the chooser shows it as chosen. */
export function holdsSavedAddress(form: AddressFields, saved: AddressFields): boolean {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  return Boolean(saved.address1.trim()) && same(form.address1, saved.address1) && same(form.city, saved.city);
}

/** How a saved address reads in the chooser: name, street, city (D146), and the country where they differ. */
export function savedAddressChoiceLabel(address: {
  label?: string | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  address1?: string | null;
  city?: string | null;
}, country?: string | null): string {
  const name = address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" ");
  return [address.label, name, address.address1, address.city, country].filter((part) => part && part.trim()).join(", ");
}
