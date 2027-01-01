import type { AddressPartKey } from "@/features/account/utils/addressRegions";

/** What a code in an address looks like: checked by the browser, `example` shown in the empty field. */
export type AddressCode = { pattern: string; example: string; numeric: boolean };

const digits = (count: number, example: string): AddressCode => ({
  pattern: `\\d{${count}}`,
  example,
  numeric: true,
});

/**
 * Codes with one fixed form in their country. Saudi Arabia's National Address: building and
 * additional number of 4 digits, postal code of 5, short address of 4 letters and 4 digits.
 * Qatar's zones are numbered 1 to 98.
 */
const PART_CODES: Readonly<Record<string, Partial<Record<AddressPartKey, AddressCode>>>> = {
  SA: {
    building: digits(4, "8228"),
    additionalNumber: digits(4, "2121"),
    shortAddress: { pattern: "[A-Za-z]{4}\\d{4}", example: "RRRD2929", numeric: false },
  },
  QA: { zone: { pattern: "\\d{1,2}", example: "61", numeric: true } },
};

const POSTAL_CODES: Readonly<Record<string, AddressCode>> = {
  SA: digits(5, "12345"),
  KW: digits(5, "12345"),
  US: { pattern: "\\d{5}(-\\d{4})?", example: "10001", numeric: false },
};

export function addressPartCode(countryCode: string, key: AddressPartKey): AddressCode | null {
  return PART_CODES[countryCode]?.[key] ?? null;
}

export function postalCodeFormat(countryCode: string): AddressCode | null {
  return POSTAL_CODES[countryCode] ?? null;
}

/** Digits typed on an Arabic or Persian keyboard as 0-9: couriers and D365 read those. */
export function latinDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
}
