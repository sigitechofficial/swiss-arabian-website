import { countryUsesPostalCode } from "@/lib/address/postalCodes";
import type { AddressFormatField } from "@/features/account/utils/addressRegions";
import type { CheckoutFieldRule, CheckoutFields } from "../types/checkout";

/** What the checkout form asks for here, after the delivery country is taken into account. */
export interface CheckoutFieldRules {
  emailRequired: boolean;
  company: CheckoutFieldRule;
  address2: CheckoutFieldRule;
  /** HIDDEN where the delivery country has no postcodes. */
  postalCode: CheckoutFieldRule;
}

/** The delivery fields a brand or market can ask for on top of the address itself. */
export type ExtraAddressField = "company" | "address2" | "postalCode";

/**
 * The market's rules (admin: Settings → Checkout) for this delivery country. Without rules from the
 * backend (an older one) it is the checkout as it always was: email, an optional second address
 * line, no company, and a postcode that is required only where the market delivers to several countries.
 * A country whose own address format requires the postcode (Saudi Arabia) always requires it.
 */
export function checkoutFieldRules(
  fields: CheckoutFields | null | undefined,
  delivery: {
    countryCode: string;
    severalCountries: boolean;
    format?: readonly AddressFormatField[] | null;
  },
): CheckoutFieldRules {
  const automatic: CheckoutFieldRule = delivery.severalCountries ? "REQUIRED" : "OPTIONAL";
  const postal = fields?.postalCode ?? "AUTOMATIC";
  return {
    emailRequired: fields?.email !== "OPTIONAL",
    company: fields?.company ?? "HIDDEN",
    address2: fields?.addressLine2 ?? "OPTIONAL",
    postalCode: !countryUsesPostalCode(delivery.countryCode)
      ? "HIDDEN"
      : delivery.format?.some((field) => field.key === "postalCode" && field.required)
        ? "REQUIRED"
        : postal === "AUTOMATIC"
          ? automatic
          : postal,
  };
}

/** The required fields a chosen saved address does not hold: checkout asks for them under it. */
export function missingFromSavedAddress(
  rules: CheckoutFieldRules,
  address: Partial<Record<ExtraAddressField, string | undefined>> | null,
): ExtraAddressField[] {
  if (!address) return [];
  return (["company", "address2", "postalCode"] as const).filter(
    (field) => rules[field] === "REQUIRED" && !address[field]?.trim(),
  );
}
