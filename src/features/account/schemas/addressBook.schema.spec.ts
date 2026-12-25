import { describe, expect, it } from "vitest";
import { addressBookSchema, addressFormToDto } from "./addressBook.schema";

const values = (over: { countryCode: string; postalCode?: string }) =>
  addressBookSchema.parse({ address1: "1 High Street", city: "London", isDefaultShipping: true, isDefaultBilling: false, ...over });

describe("a saved address's postcode", () => {
  it("is saved as typed, letters included", () => {
    expect(addressFormToDto(values({ countryCode: "GB", postalCode: " SW1A 1AA " })).postalCode).toBe("SW1A 1AA");
  });

  it("is sent empty when cleared, or when the country has none, so an old one does not stay", () => {
    expect(addressFormToDto(values({ countryCode: "GB", postalCode: "" })).postalCode).toBe("");
    expect(addressFormToDto(values({ countryCode: "AE", postalCode: "SW1A 1AA" })).postalCode).toBe("");
  });
});
