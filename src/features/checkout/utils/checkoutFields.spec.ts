import { describe, expect, it } from "vitest";
import type { CheckoutFields } from "../types/checkout";
import { checkoutFieldRules, missingFromSavedAddress } from "./checkoutFields";

const usual: CheckoutFields = { email: "REQUIRED", company: "HIDDEN", addressLine2: "OPTIONAL", postalCode: "AUTOMATIC" };

describe("checkoutFieldRules", () => {
  it("is today's checkout with the default settings, and with an older backend that sends none", () => {
    for (const delivery of [
      { countryCode: "AE", severalCountries: false },
      { countryCode: "GB", severalCountries: false },
      { countryCode: "GB", severalCountries: true },
    ]) {
      expect(checkoutFieldRules(usual, delivery)).toEqual(checkoutFieldRules(undefined, delivery));
    }
    expect(checkoutFieldRules(undefined, { countryCode: "AE", severalCountries: false })).toEqual({
      emailRequired: true,
      company: "HIDDEN",
      address2: "OPTIONAL",
      postalCode: "HIDDEN",
    });
  });

  it("asks for a postcode automatically only where the market delivers to several countries", () => {
    expect(checkoutFieldRules(usual, { countryCode: "GB", severalCountries: true }).postalCode).toBe("REQUIRED");
    expect(checkoutFieldRules(usual, { countryCode: "GB", severalCountries: false }).postalCode).toBe("OPTIONAL");
    expect(
      checkoutFieldRules({ ...usual, postalCode: "OPTIONAL" }, { countryCode: "GB", severalCountries: true }).postalCode,
    ).toBe("OPTIONAL");
  });

  it("lists the required fields a saved address does not hold", () => {
    const rules = checkoutFieldRules(
      { ...usual, company: "REQUIRED", addressLine2: "REQUIRED" },
      { countryCode: "AE", severalCountries: false },
    );
    expect(missingFromSavedAddress(rules, { company: " ", address2: "Flat 4" })).toEqual(["company"]);
    expect(missingFromSavedAddress(rules, null)).toEqual([]);
  });
});
