import { describe, expect, it } from "vitest";
import { groupSearchNamed, parseSearchReading, searchNamedHref, shopByNamed } from "./searchReading";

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

  it("Shop by: each shown name once (a family wins), families then collections then notes, six at most", () => {
    const named = parseSearchReading({
      named: [
        { kind: "note", key: "oud", label: "Oud", productCount: 4 },
        { kind: "collection", key: "oud-col", label: "OUD", productCount: 5 },
        { kind: "family", key: "oud", label: "Oud", productCount: 7 },
        { kind: "collection", key: "oriental-oud", label: "ORIENTAL Oud", productCount: 3 },
        ...["a", "b", "c", "d", "e"].map((key) => ({ kind: "note", key, label: key.toUpperCase() + "mber", productCount: 1 })),
      ],
    })!.named;
    const chips = shopByNamed(named);
    expect(chips.map((n) => `${n.kind}:${n.label}`)).toEqual([
      "family:Oud",
      "collection:Oriental Oud",
      "note:Amber",
      "note:Bmber",
      "note:Cmber",
      "note:Dmber",
    ]);
  });
});
