import { describe, expect, it } from "vitest";
import { destinationCountries, startingCountry } from "./destinationCountries";

describe("destination countries (UAE-G825, UAE-G908)", () => {
  it("is null for a one-country market or methods without a country list", () => {
    expect(destinationCountries(null, "AE")).toBeNull();
    expect(destinationCountries([], "AE")).toBeNull();
    expect(destinationCountries(["ae"], "AE")).toBeNull();
  });

  it("lists the countries of a market that delivers abroad, once each, in order", () => {
    expect(destinationCountries(["GB", "us", "GB", "x", "DE"], "US")).toEqual(["GB", "US", "DE"]);
    // One country that is not the market's own still asks (and shows it).
    expect(destinationCountries(["GB"], "US")).toEqual(["GB"]);
  });

  it("starts a multi-country market on the visitor's country, never the market's nominal one", () => {
    expect(startingCountry({ destinations: ["GB", "US"], marketCountry: "US", visitorCountry: "gb" })).toBe("GB");
    expect(startingCountry({ destinations: ["GB", "DE"], marketCountry: "US", visitorCountry: "FR" })).toBeNull();
    expect(startingCountry({ destinations: ["GB", "DE"], marketCountry: "US", visitorCountry: null })).toBeNull();
    expect(startingCountry({ destinations: null, marketCountry: "kw", visitorCountry: "GB" })).toBe("KW");
  });
});
