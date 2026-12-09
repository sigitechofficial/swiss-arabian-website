import { describe, expect, it } from "vitest";
import { countryUsesPostalCode } from "./postalCodes";

/** C90: checkout asked UAE shoppers for a postal code the UAE does not have. */
describe("countryUsesPostalCode (C90)", () => {
  it("has none for the UAE and Qatar", () => {
    expect(countryUsesPostalCode("AE")).toBe(false);
    expect(countryUsesPostalCode("qa")).toBe(false);
  });

  it("asks where the country has postal codes, or when the country is not known", () => {
    for (const code of ["SA", "KW", "OM", "GB", "US", "", null, undefined]) {
      expect(countryUsesPostalCode(code)).toBe(true);
    }
  });
});
