import { describe, expect, it } from "vitest";
import { FULL_WIDTH, HALF_WIDTH, fieldWidths } from "./fieldWidths";

/** The rows of the widest form: the keys that share one, from each field's widest share of 6. */
function rows(keys: string[]): string[][] {
  const widths = fieldWidths(keys);
  const out: string[][] = [];
  let used = 6;
  for (const key of keys) {
    const width = widths[key]!;
    const share = width.includes("min-[1200px]:col-span-2") ? 2 : /(^|:| )col-span-3/.test(width) ? 3 : 6;
    if (used + share > 6) {
      out.push([]);
      used = 0;
    }
    out.at(-1)!.push(key);
    used += share;
  }
  return out;
}

describe("address field widths", () => {
  it("Saudi Arabia: five rows of two", () => {
    expect(
      rows(["region", "city", "district", "street", "building", "additionalNumber", "floor", "flat", "postalCode", "shortAddress"]),
    ).toEqual([
      ["region", "city"],
      ["district", "street"],
      ["building", "additionalNumber"],
      ["floor", "flat"],
      ["postalCode", "shortAddress"],
    ]);
  });

  it("Qatar: the last three share a row, so none stands alone", () => {
    expect(rows(["region", "city", "zone", "street", "building", "floor", "flat"])).toEqual([
      ["region", "city"],
      ["zone", "street"],
      ["building", "floor", "flat"],
    ]);
  });

  it("the classic form: City and Emirate, or City, State and ZIP code, under whole address lines", () => {
    expect(rows(["address1", "address2", "city", "region"])).toEqual([["address1"], ["address2"], ["city", "region"]]);
    expect(rows(["address1", "city", "region", "postalCode"])).toEqual([["address1"], ["city", "region", "postalCode"]]);
  });

  it("floor and flat stay side by side on a small phone, other fields take the whole row", () => {
    const widths = fieldWidths(["building", "street", "floor", "flat"]);
    expect([widths.floor, widths.flat]).toEqual(["col-span-3 self-end", "col-span-3 self-end"]);
    expect(widths.building).toBe(HALF_WIDTH);
    expect(fieldWidths(["address1", "city"]).city).toBe(FULL_WIDTH);
  });

  it("a long label's row changes width as one, so its two boxes stay level", () => {
    const widths = fieldWidths(["region", "city", "building", "additionalNumber", "postalCode", "shortAddress"]);
    expect(widths.postalCode).toBe(widths.shortAddress);
    expect(widths.building).toBe(widths.additionalNumber);
    expect(new Set([widths.city, widths.building, widths.postalCode]).size).toBe(3);
  });
});
