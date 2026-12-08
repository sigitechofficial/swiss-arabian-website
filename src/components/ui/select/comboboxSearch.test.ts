import { describe, expect, it } from "vitest";
import { COUNTRY_OPTIONS_AR, COUNTRY_OPTIONS_EN } from "@/features/checkout/testing/countryQuestionOptions.fixture";
import { foldSearchText, rankComboboxOptions, searchKey } from "./comboboxSearch";

const en = COUNTRY_OPTIONS_EN.map((o) => ({ ...o, keywords: [o.value, ...(o.keywords ?? [])] }));
const ar = COUNTRY_OPTIONS_AR.map((o) => ({ ...o, keywords: [o.value, ...(o.keywords ?? [])] }));
const found = (options: typeof en, query: string) => rankComboboxOptions(options, query).map((f) => f.option.value);
const how = (options: typeof en, query: string) => rankComboboxOptions(options, query).map((f) => [f.option.value, f.tier]);

describe("dropdown search ranking (UAE-G671)", () => {
  it("puts a whole nationality word, short form or code first", () => {
    expect(found(en, "indian")[0]).toBe("IN");
    expect(found(en, "Indian")[0]).toBe("IN");
    expect(found(en, "uk")[0]).toBe("GB");
    expect(found(en, "UK")).toContain("UA"); // Ukraine still listed, after the exact match.
    expect(found(en, "uae")[0]).toBe("AE");
    expect(found(en, "U.A.E.")[0]).toBe("AE");
    expect(found(en, "ksa")[0]).toBe("SA");
    expect(found(en, "pakistani")[0]).toBe("PK");
    expect(found(en, "emirati")[0]).toBe("AE");
    expect(found(en, "omani")[0]).toBe("OM");
    expect(found(en, "egyptian")[0]).toBe("EG");
    expect(found(en, "filipino")[0]).toBe("PH");
    expect(found(en, "british")[0]).toBe("GB");
    expect(how(en, "uk").slice(0, 2)).toEqual([
      ["GB", "EXACT"],
      ["UA", "PREFIX"],
    ]);
  });

  it("then a name or word start, then text inside a name", () => {
    expect(how(en, "unit")[0]).toEqual(["AE", "PREFIX"]);
    expect(how(en, "arab emir")[0]).toEqual(["AE", "PREFIX"]);
    expect(how(en, "kistan")).toEqual([["PK", "CONTAINS"]]);
    // Two letters inside a name are too few to mean anything.
    expect(found(en, "ki")).not.toContain("PK");
  });

  it("suggests a close spelling only when nothing else matches", () => {
    expect(how(en, "pakistni")).toEqual([["PK", "CLOSE"]]);
    expect(found(en, "brittish")[0]).toBe("GB");
    expect(found(en, "egyptan")[0]).toBe("EG");
    // Too far from any spelling: nothing, rather than a wild guess.
    expect(found(en, "brisitsj")).toEqual([]);
    // Too short to guess from.
    expect(found(en, "indx")).toEqual([]);
  });

  it("finds Arabic nationality words and names, with or without the article and letter variants", () => {
    expect(found(ar, "هندي")[0]).toBe("IN");
    expect(found(ar, "الهندي")[0]).toBe("IN");
    expect(found(ar, "الهند")[0]).toBe("IN");
    expect(found(ar, "مصري")[0]).toBe("EG");
    expect(found(ar, "اماراتي")[0]).toBe("AE");
    expect(found(ar, "إماراتي")[0]).toBe("AE");
    expect(found(ar, "سلطنة عمان")[0]).toBe("OM");
    // The English name and the code still work on the Arabic page.
    expect(found(ar, "india")[0]).toBe("IN");
    expect(found(ar, "AE")[0]).toBe("AE");
    // "هندي" is not the start of Honduras (هندوراس).
    expect(found(ar, "هندي")).not.toContain("HN");
    // And Arabic on the English page.
    expect(found(en, "هندي")[0]).toBe("IN");
  });

  it("keeps the list order when nothing is typed (suggested countries first)", () => {
    expect(found(en, "")).toEqual(en.map((o) => o.value));
    expect(found(en, "  ")).toEqual(en.map((o) => o.value));
  });

  it("folds text the way the backend matcher compares it", () => {
    expect(foldSearchText("Côte")).toBe("cote");
    expect(searchKey("U.A.E.")).toBe("uae");
    expect(searchKey("الإمارات")).toBe(searchKey("امارات"));
    expect(searchKey("سلطنة")).toBe(searchKey("سلطنه"));
  });
});
