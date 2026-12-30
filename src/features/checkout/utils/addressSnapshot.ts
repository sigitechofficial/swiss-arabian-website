import { toE164Phone } from "@/features/auth/api/auth.service";
import { addressLinesFromParts, type AddressPartKey } from "@/features/account/utils/addressRegions";
import type { CheckoutAddressSnapshot } from "../types/checkout";

/** What the checkout form collects for one address. */
export type AddressFields = {
  fullName: string;
  /** Asked for only where the market's checkout settings say so. */
  company?: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  emirate: string;
  postalCode?: string;
};

/**
 * The parts of a country's address format (UAE-G827: Kuwait's area, block, street…), when the
 * form asked for them; joined into address1 / address2 / city when the address is sent.
 */
export type AddressParts = Partial<Record<AddressPartKey, string>>;

/** The address lines to send: the format's parts joined when the form used them, else as typed. */
export function addressLines(
  fields: AddressFields,
  parts?: AddressParts | null,
): { address1: string; address2: string; city: string } {
  if (parts && Object.values(parts).some((value) => value?.trim())) {
    const lines = addressLinesFromParts(parts);
    return {
      address1: lines.address1 || fields.address1,
      address2: lines.address2 || fields.address2 || "",
      city: lines.city || fields.city,
    };
  }
  return { address1: fields.address1, address2: fields.address2 ?? "", city: fields.city };
}

/**
 * Build the JSON the address endpoint stores. The snapshot is free-form (the
 * spec types it as a plain object), so the emirate travels as `province` and
 * the contact email rides along — there's no other endpoint to attach a guest's
 * email once the session exists.
 */
export function buildAddressSnapshot(
  fields: AddressFields,
  extra: { email?: string; countryCode?: string | null; parts?: AddressParts | null } = {},
): CheckoutAddressSnapshot {
  const lines = addressLines(fields, extra.parts);
  const snapshot: CheckoutAddressSnapshot = {
    fullName: fields.fullName.trim(),
    address1: lines.address1.trim(),
    city: lines.city.trim(),
    phone: toE164Phone(fields.phone),
  };
  // The market's country; without one the checkout session keeps its own market's (no default).
  if (extra.countryCode) snapshot.countryCode = extra.countryCode;
  // Only a postcode the shopper gave is stored: the UAE has none, and a stand-in
  // value would show on order pages and travel to carriers and D365. Payment
  // providers that need one get their own default at their boundary.
  if (fields.postalCode?.trim()) snapshot.postalCode = fields.postalCode.trim();
  if (fields.company?.trim()) snapshot.company = fields.company.trim();
  if (lines.address2.trim()) snapshot.address2 = lines.address2.trim();
  if (fields.emirate) snapshot.province = fields.emirate;
  if (extra.email?.trim()) snapshot.email = extra.email.trim();
  return snapshot;
}
