import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";
import type { CreateCustomerAddressDto } from "../types/customerAccount";
import { countryLabel } from "../utils/addressDisplay";
import { countryUsesPostalCode } from "@/lib/address/postalCodes";
import { formError } from "@/lib/i18n/formErrors";


export const addressBookSchema = z.object({
  firstName: z.string().trim().max(100).optional().or(z.literal("")),
  lastName: z.string().trim().max(100).optional().or(z.literal("")),
  address1: z.string().trim().min(1, formError("formError.addressRequired")).max(255),
  address2: z.string().trim().max(255).optional().or(z.literal("")),
  city: z.string().trim().min(1, formError("formError.cityRequired")).max(100),
  province: z.string().trim().max(100).optional().or(z.literal("")),
  // Optional here; a checkout that ships across borders asks for a missing one.
  postalCode: z.string().trim().max(32).optional().or(z.literal("")),
  countryCode: z.string().min(2, formError("formError.countryRequired")),
  // Optional, but a typed number must be a real one for its country.
  phone: z
    .string()
    .trim()
    .max(32)
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || isValidPhoneNumber(value), formError("formError.phoneInvalid")),
  isDefaultShipping: z.boolean(),
  isDefaultBilling: z.boolean(),
});

export type AddressBookFormValues = z.infer<typeof addressBookSchema>;

/** Address form values → the address book API body (a shipping address). */
export function addressFormToDto(values: AddressBookFormValues): CreateCustomerAddressDto {
  const phone = values.phone?.trim();
  return {
    type: "SHIPPING",
    firstName: values.firstName?.trim() || undefined,
    lastName: values.lastName?.trim() || undefined,
    address1: values.address1.trim(),
    address2: values.address2?.trim() || undefined,
    city: values.city.trim(),
    province: values.province?.trim() || undefined,
    // Always sent, so clearing it or moving to a country without postcodes takes effect.
    postalCode: countryUsesPostalCode(values.countryCode) ? (values.postalCode?.trim() ?? "") : "",
    // Stored addresses keep the country's English name beside its code (any country, from `Intl`).
    country: countryLabel(values.countryCode, "en"),
    countryCode: values.countryCode,
    phone: phone || undefined,
    isDefaultShipping: values.isDefaultShipping,
    isDefaultBilling: values.isDefaultBilling,
  };
}
