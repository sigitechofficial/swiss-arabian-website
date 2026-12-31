import { describe, expect, it } from "vitest";
import type { CountryRegionSet } from "@/features/account/utils/addressRegions";
import { addressNeedsCity, savedAddressIncomplete } from "./savedAddressComplete";

const emirates: CountryRegionSet = { countryCode: "AE", kind: "EMIRATE", regions: ["Dubai", "Sharjah"], aliases: {} };
const whole = {
  fullName: "Sara Test",
  company: "",
  phone: "+971501234567",
  address1: "Street 1",
  address2: "",
  city: "Dubai",
  emirate: "Dubai",
  postalCode: "",
};

describe("a saved address the delivery form would not take (785)", () => {
  it("takes a whole one, with or without the country's region list", () => {
    expect(savedAddressIncomplete(whole, emirates)).toBe(false);
    expect(savedAddressIncomplete({ ...whole, emirate: "" }, null)).toBe(false);
  });

  it.each([
    ["name", { fullName: " " }],
    ["phone", { phone: "" }],
    ["valid phone", { phone: "+97150" }],
    ["street", { address1: "" }],
    ["street of three letters", { address1: "ab" }],
    ["city", { city: " " }],
    ["emirate", { emirate: "" }],
    ["emirate of the list", { emirate: "Dubay" }],
  ])("opens one without its %s", (_what, lacks) => {
    expect(savedAddressIncomplete({ ...whole, ...lacks }, emirates)).toBe(true);
  });

  it("asks for a city only where the country's form does", () => {
    const form = (...format: NonNullable<CountryRegionSet["format"]>): CountryRegionSet => ({ ...emirates, format });
    const noCity = form({ key: "street", required: true }, { key: "city", required: false });
    expect(addressNeedsCity(noCity)).toBe(false);
    expect(savedAddressIncomplete({ ...whole, city: "" }, noCity)).toBe(false);
    expect(addressNeedsCity(form({ key: "area", required: true }))).toBe(true);
    expect(addressNeedsCity(null)).toBe(true);
  });
});
