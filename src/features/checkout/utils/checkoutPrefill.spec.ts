import { describe, expect, it } from "vitest";
import type { CountryRegionSet } from "@/features/account/utils/addressRegions";
import type { AddressFields } from "./addressSnapshot";
import { fillAddress, savedAddressFields, touchedFieldFor } from "./checkoutPrefill";

const EMPTY: AddressFields = { fullName: "", phone: "", address1: "", address2: "", city: "", emirate: "", postalCode: "" };
const none = () => false;

describe("touchedFieldFor", () => {
  it("names the checkout form's fields", () => {
    expect(touchedFieldFor("email")).toBe("email");
    expect(touchedFieldFor("delName")).toBe("shipping.fullName");
    expect(touchedFieldFor("delFirstName")).toBe("shipping.fullName");
    expect(touchedFieldFor("delLastName")).toBe("shipping.fullName");
    expect(touchedFieldFor("delPhone")).toBe("shipping.phone");
    expect(touchedFieldFor("delAddr1")).toBe("shipping.address1");
    expect(touchedFieldFor("delPostal")).toBe("shipping.postalCode");
    expect(touchedFieldFor("billCity")).toBe("billing");
    expect(touchedFieldFor("billingSame")).toBe("billing");
  });

  it("ignores everything else", () => {
    expect(touchedFieldFor("deliveryMethod")).toBeNull();
    expect(touchedFieldFor("payMethod")).toBeNull();
    expect(touchedFieldFor("")).toBeNull();
    expect(touchedFieldFor(null)).toBeNull();
  });
});

describe("fillAddress", () => {
  it("fills empty fields only, unless told to replace", () => {
    const prev = { ...EMPTY, fullName: "From profile" };
    const source = { fullName: "Typed for this bag", city: "Dubai" };
    expect(fillAddress(prev, source, none)).toEqual({ ...EMPTY, fullName: "From profile", city: "Dubai" });
    expect(fillAddress(prev, source, none, { replace: true })).toEqual({
      ...EMPTY,
      fullName: "Typed for this bag",
      city: "Dubai",
    });
  });

  it("never fills a field the shopper is in, even an empty one (live test: name typed twice)", () => {
    const touched = (field: keyof AddressFields) => field === "fullName" || field === "phone";
    const prev = { ...EMPTY, fullName: "Qa Journey Three" };
    const source = { fullName: "Qa Journey Three", phone: "+971501110003", address1: "Test Street 1" };
    expect(fillAddress(prev, source, touched, { replace: true })).toEqual({
      ...EMPTY,
      fullName: "Qa Journey Three",
      address1: "Test Street 1",
    });
  });

  it("does not blank a field when the source has nothing for it", () => {
    const prev = { ...EMPTY, city: "Sharjah" };
    expect(fillAddress(prev, { city: "  " }, none, { replace: true }).city).toBe("Sharjah");
  });
});

describe("savedAddressFields", () => {
  const uae: CountryRegionSet = {
    countryCode: "AE",
    kind: "emirate",
    regions: ["Abu Dhabi", "Dubai", "Sharjah"],
    aliases: {},
  } as CountryRegionSet;

  it("maps a saved checkout address to form fields, region matched to the market's list", () => {
    expect(
      savedAddressFields(
        { fullName: "Qa", phone: "+971501110003", address1: "Test Street 1", city: "Dubai", province: "dubai", countryCode: "AE" },
        uae,
      ),
    ).toEqual({
      fullName: "Qa",
      company: "",
      phone: "+971501110003",
      address1: "Test Street 1",
      address2: "",
      city: "Dubai",
      emirate: "Dubai",
      postalCode: "",
    });
  });

  it("gives nothing without an address", () => {
    expect(savedAddressFields(null, uae)).toEqual({});
  });
});
