import { describe, expect, it } from "vitest";
import { parseSearchReading, searchNamedHref } from "./searchReading";

describe("parseSearchReading", () => {
  it("shows names typed in capitals as the site shows every name, and keeps names written on purpose", () => {
    const reading = parseSearchReading({
      query: "heritage",
      named: [
        { kind: "collection", key: "heritage", label: "HERITAGE COLLECTION", productCount: 18 },
        { kind: "collection", key: "perfume-oil", label: "Perfume Oil", productCount: 77 },
        { kind: "note", key: "عود", label: "عود", productCount: 4 },
      ],
      explore: [{ kind: "collection", key: "perfumes", label: "PERFUMES", productCount: 40 }],
    });
    expect(reading?.named.map((n) => n.label)).toEqual(["Heritage Collection", "Perfume Oil", "عود"]);
    expect(reading?.explore.map((n) => n.label)).toEqual(["Perfumes"]);
    expect(searchNamedHref(reading!.named[0])).toBe("/collections/heritage");
  });
});
