import { describe, expect, it } from "vitest";
import { groupSearchNamed, parseSearchReading, searchNamedHref } from "./searchReading";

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

  it("groups named places by kind, kinds in the order they first come", () => {
    const named = parseSearchReading({
      named: [
        { kind: "family", key: "woody", label: "Woody", productCount: 9 },
        { kind: "note", key: "woody", label: "Woody", productCount: 3 },
        { kind: "family", key: "oud", label: "Oud", productCount: 7 },
        { kind: "collection", key: "heritage", label: "Heritage", productCount: 18 },
      ],
    })!.named;
    expect(groupSearchNamed(named).map((g) => [g.kind, g.items.map((i) => i.label)])).toEqual([
      ["family", ["Woody", "Oud"]],
      ["note", ["Woody"]],
      ["collection", ["Heritage"]],
    ]);
  });
});
