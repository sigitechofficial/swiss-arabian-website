import { describe, expect, it } from "vitest";
import {
  matchCountryRegion,
  normalizeCountryCode,
  regionChoices,
  regionSetFor,
  toRegionSet, addressLinesFromParts, partsFromAddress, type AddressPartKey } from "./addressRegions";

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
      areas: {},
      format: null,
    });
    expect(toRegionSet(null)).toBeNull();
    expect(toRegionSet({ countryCode: "KW", kind: "GOVERNORATE", regions: [] })).toBeNull();
  });

  it("reads a region's areas and the country's address format (UAE-G827)", () => {
    const set = toRegionSet({
      countryCode: "KW",
      kind: "GOVERNORATE",
      regions: [{ name: "Hawalli", areas: ["Salmiya", " Jabriya "] }],
      format: { fields: [{ key: "area", required: true }, { key: "block", required: true }, { key: "gate" }] },
    });
    expect(set?.areas).toEqual({ Hawalli: ["Salmiya", "Jabriya"] });
    expect(set?.format).toEqual([
      { key: "area", required: true },
      { key: "block", required: true },
    ]);
  });

  it("joins a format's parts into the address lines, like the backend", () => {
    expect(
      addressLinesFromParts({ area: "Salmiya", block: "3", street: "12", building: "7", floor: "2", flat: "5" }),
    ).toEqual({ address1: "Block 3, Street 12", address2: "Building 7, Floor 2, Flat 5", city: "Salmiya" });
  });

  it("reads the parts back out of a saved address, or leaves one it cannot read back exactly", () => {
    const format = (["area", "block", "street", "building", "flat"] as AddressPartKey[]).map((key) => ({ key, required: false }));
    const parts = { area: "Salmiya", block: "3", street: "12", building: "7", flat: "5" };
    expect(partsFromAddress(format, addressLinesFromParts(parts))).toEqual(parts);
    // A street without a label, with its own comma.
    expect(partsFromAddress(format, { address1: "Block 3, Gulf Road, near the tower", address2: "Flat 5", city: "Salmiya" })).toEqual({
      area: "Salmiya", block: "3", street: "Gulf Road, near the tower", flat: "5",
    });
    for (const address of [
      { address1: "Block 3, Street 12", address2: "behind the mosque" },
      { address1: "Gulf Road, Block 3" },
      { address1: "12 Gulf Road" },
      { address1: "Zone 61, Street 12" },
    ]) expect(partsFromAddress(format, address)).toBeNull();
    expect(partsFromAddress(null, { address1: "Block 3" })).toBeNull();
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
