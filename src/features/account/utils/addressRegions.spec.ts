import { describe, expect, it } from "vitest";
import {
  matchCountryRegion,
  normalizeCountryCode,
  regionChoices,
  regionSetFor,
  toRegionSet,
} from "./addressRegions";

/** Kuwait's list as the backend serves it (admin Settings → Address regions). */
const kuwait = toRegionSet({
  countryCode: "kw",
  kind: "GOVERNORATE",
  regions: [
    { name: "Al Asimah", aliases: ["capital"] },
    { name: "Hawalli", aliases: [] },
    { name: "Mubarak Al-Kabeer" },
  ],
});

describe("address regions from the backend", () => {
  it("reads the API list", () => {
    expect(kuwait).toEqual({
      countryCode: "KW",
      kind: "GOVERNORATE",
      regions: ["Al Asimah", "Hawalli", "Mubarak Al-Kabeer"],
      aliases: { capital: "Al Asimah" },
    });
    expect(toRegionSet(null)).toBeNull();
    expect(toRegionSet({ countryCode: "KW", kind: "GOVERNORATE", regions: [] })).toBeNull();
  });

  it("matches a map result by alias, exact or partial name, case- and accent-free", () => {
    expect(matchCountryRegion(kuwait, "Capital Governorate")).toBe("Al Asimah");
    expect(matchCountryRegion(kuwait, "hawalli")).toBe("Hawalli");
    expect(matchCountryRegion(kuwait, "", "Mubarak Al Kabeer Governorate")).toBe("Mubarak Al-Kabeer");
    expect(matchCountryRegion(kuwait, "Jahra")).toBe("");
  });

  it("without a list keeps the value as written (free text)", () => {
    expect(matchCountryRegion(null, "  Doha ")).toBe("Doha");
  });

  it("uses a list only for its own country", () => {
    expect(regionSetFor(kuwait, "KW")).toBe(kuwait);
    expect(regionSetFor(kuwait, "QA")).toBeNull();
  });

  it("keeps a saved region that is no longer listed", () => {
    expect(regionChoices(kuwait, "Old Region")).toEqual(["Old Region", "Al Asimah", "Hawalli", "Mubarak Al-Kabeer"]);
  });

  it("reads ISO country codes only: a market code is never a country", () => {
    expect(normalizeCountryCode(" kw ")).toBe("KW");
    expect(normalizeCountryCode("UAE")).toBe("");
    expect(normalizeCountryCode("KWT")).toBe("");
  });
});
