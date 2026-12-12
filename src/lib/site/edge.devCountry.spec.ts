import { describe, expect, it } from "vitest";
import { devCountryAllowed, devVisitorCountry } from "./edge";

/** Owner 2026-12-12: see the country prompt on dev, which has no edge (so no visitor country). */
describe("the dev country switch", () => {
  it("is honoured only when the environment is exactly local or dev", () => {
    expect(devCountryAllowed("local")).toBe(true);
    expect(devCountryAllowed("dev")).toBe(true);
    for (const value of ["staging", "production", "", undefined, "Dev", "development"]) {
      expect(devCountryAllowed(value)).toBe(false);
    }
  });

  it("?visitorCountry=SA gives Saudi Arabia and saves it", () => {
    expect(devVisitorCountry({ appEnv: "dev", param: "sa", sent: null })).toEqual({ country: "SA", cookie: "SA" });
  });

  it("keeps the saved country on later pages, and ?visitorCountry= clears it", () => {
    expect(devVisitorCountry({ appEnv: "dev", param: null, sent: "SA" })).toEqual({ country: "SA", cookie: undefined });
    expect(devVisitorCountry({ appEnv: "dev", param: "", sent: "SA" })).toEqual({ country: null, cookie: null });
  });

  it("ignores the parameter and the cookie on staging and production", () => {
    for (const appEnv of ["staging", "production"]) {
      expect(devVisitorCountry({ appEnv, param: "SA", sent: "SA" })).toEqual({ country: null, cookie: undefined });
    }
  });

  it("refuses anything that is not a two-letter country", () => {
    expect(devVisitorCountry({ appEnv: "dev", param: "<script>", sent: null })).toEqual({ country: null, cookie: null });
  });
});
