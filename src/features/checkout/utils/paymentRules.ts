import type {
  CheckoutAddressSnapshot,
  CheckoutPaymentRules,
  CheckoutSavedAddress,
  PaymentMethodOption,
} from "../types/checkout";
import { addressLines, buildAddressSnapshot, type AddressFields, type AddressParts } from "./addressSnapshot";

/** The methods a rule hides now; a change means the payment list is read again. */
export const paymentRulesKey = (rules: CheckoutPaymentRules | null | undefined): string =>
  [...(rules?.hidden ?? [])].sort().join(",");

export const hiddenByRule = (
  method: Pick<PaymentMethodOption, "methodCode"> | null | undefined,
  rules: CheckoutPaymentRules | null | undefined,
): boolean => Boolean(method && rules?.hidden.includes(method.methodCode));

/** What decides a place rule: country, region and city as they would be sent with the order. */
export function placeKey(place: Partial<CheckoutAddressSnapshot> | null | undefined): string {
  return [place?.countryCode, place?.province, place?.city].map((part) => part?.trim() ?? "").join("|");
}

/**
 * The address to send as soon as the region or city changes. Only the place, until the shopper has
 * given this bag's address once: from then on the saved one is replaced as a whole, so an old street
 * never ends up under a new city.
 */
export function placeSnapshot(
  fields: AddressFields,
  extra: {
    countryCode?: string | null;
    parts?: AddressParts | null;
    saved?: CheckoutSavedAddress | null;
  },
): Partial<CheckoutAddressSnapshot> {
  const { countryCode, parts, saved } = extra;
  if (!saved) {
    const city = addressLines(fields, parts).city.trim();
    return {
      ...(countryCode ? { countryCode } : {}),
      ...(fields.emirate ? { province: fields.emirate } : {}),
      ...(city ? { city } : {}),
    };
  }
  const { phone, email } = saved.shipping;
  return {
    ...buildAddressSnapshot(fields, { countryCode, parts, email }),
    ...(phone ? { phone } : {}),
  };
}
