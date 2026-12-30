import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { applyPending, checkMessages, checkWebsite, translationsLostOnRename } from "../../../scripts/i18n-check.mjs";

/** `npm run i18n:check`: every message file against English (keys, slots, plurals). */
describe("i18n:check", () => {
  it("passes for the message files, brand storefront files and approvals in the repository", () => {
    const result = checkWebsite(path.resolve(__dirname, "../../.."));
    expect(result.messages.map((file) => file.locale)).toEqual(expect.arrayContaining(["ar", "fr"]));
    for (const file of result.messages) expect({ locale: file.locale, errors: file.errors }).toEqual({ locale: file.locale, errors: [] });
    expect(result.brands.length).toBeGreaterThan(0);
    for (const { brand, results } of result.brands) {
      expect(results.length).toBeGreaterThan(0);
      for (const file of results) {
        expect({ brand, file: `${file.locale}/${file.name}`, errors: file.errors }).toEqual({ brand, file: `${file.locale}/${file.name}`, errors: [] });
      }
    }
    expect(result.approvals).toEqual([]);
    expect(result.pendingErrors).toEqual([]);
  });

  it("a missing translation fails unless the owner's pending list names it; the list only shrinks", () => {
    const english = { home: "Home", cart: "Bag", old: "x" };
    const fr = checkMessages(english, { old: "x" }, "fr");
    const known = new Set(Object.keys(english));
    expect(applyPending({ ...fr, locale: "fr", known }, [], "site").errors).toEqual([
      "home: no fr translation (translate it, or list it under fr › site in translations-pending.json for the owner)",
      "cart: no fr translation (translate it, or list it under fr › site in translations-pending.json for the owner)",
    ]);
    const listed = applyPending({ ...fr, locale: "fr", known }, ["home", "cart"], "site");
    expect(listed.errors).toEqual([]);
    expect(listed.pending).toEqual(["home", "cart"]);
    expect(applyPending({ ...fr, locale: "fr", known }, ["home", "cart", "old", "gone"], "site").errors).toEqual([
      "old: translated now; remove it from translations-pending.json (fr › site)",
      "gone: listed as pending but not an English key; remove it from translations-pending.json",
    ]);
  });

  it("finds unknown keys, changed slots, wrong shapes, unknown plural forms and missing plural forms", () => {
    const english = {
      home: "Home",
      greet: "Hi {name}",
      count: { one: "{count} item", other: "{count} items" },
      "promo.viewAllBenefits": "View all {count} benefits",
    };
    const result = checkMessages(
      english,
      {
        $comment: "DRAFT",
        greet: "Salut {nom}",
        count: "articles",
        extra: "x",
        "promo.viewAllBenefits": "{label} ({count})",
      },
      "fr",
    );
    expect(result.errors).toEqual([
      "greet: placeholders {nom} differ from English {name}",
      "count: needs plural forms like English",
      "extra: not an English key",
    ]);
    expect(result.missing).toEqual(["home"]);
    const plural = checkMessages(english, { count: { one: "{count} article", other: "{count} articles" } }, "fr");
    expect(plural.errors).toEqual(['count: plural forms missing for fr: many (they would read "other")']);
    const bogus = checkMessages(english, { count: { one: "{count} article", many: "{count} d’articles", other: "{count} articles", bogus: "x" } }, "fr");
    expect(bogus.errors).toEqual(["count: unknown plural form bogus (plural forms are zero, one, two, few, many, other)"]);
    const noOther = checkMessages(english, { count: { one: "{count} article", many: "{count} d’articles" } }, "fr");
    expect(noOther.errors).toEqual(['count: plural forms need "other"']);
  });

  it("names the plural forms each language's own rules need, in any language", () => {
    const english = { ways: { one: "{count} way", other: "{count} ways" } };
    const errorsIn = (locale: string, forms: Record<string, string>) => checkMessages(english, { ways: forms }, locale).errors;
    const text = "{count} x";
    expect(errorsIn("ar", { other: text })).toEqual(['ways: plural forms missing for ar: zero, one, two, few, many (they would read "other")']);
    expect(errorsIn("pl", { one: text, other: text })).toEqual(['ways: plural forms missing for pl: few, many (they would read "other")']);
    expect(errorsIn("de", { one: text, other: text })).toEqual([]);
    expect(errorsIn("ja", { other: text })).toEqual([]);
  });

  it('reads only own keys (a key named "constructor" is not an English key)', () => {
    expect(checkMessages({ home: "Home" }, JSON.parse('{"constructor":"x","toString":"y"}'), "fr").errors).toEqual([
      "constructor: not an English key",
      "toString: not an English key",
    ]);
  });

  describe("brand storefront files and approvals", () => {
    let root: string;
    const write = (file: string, data: unknown) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), JSON.stringify(data));
    };
    beforeEach(() => {
      root = mkdtempSync(path.join(tmpdir(), "i18n-check-"));
      write("src/messages/en.json", { home: "Home" });
      write("src/brands/demo/i18n/messages/en/shell.json", { menu: "Menu" });
    });
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    it("checks each brand's area files against English and refuses an area English does not have", () => {
      write("src/brands/demo/i18n/messages/ar/shell.json", { menu: "القائمة", extra: "x" });
      write("src/brands/demo/i18n/messages/ar/unknown.json", {});
      const [{ brand, results }] = checkWebsite(root).brands;
      expect(brand).toBe("demo");
      expect(results.map((file: { name: string; errors: string[] }) => [file.name, file.errors])).toEqual([
        ["shell.json", ["extra: not an English key"]],
        ["unknown.json", ["unknown.json: no such area in English"]],
      ]);
    });

    it("refuses an approval for a text that does not exist", () => {
      write("src/lib/i18n/translation-approvals.json", {
        approvals: [{ by: "Example Pay", keys: ["site:home", "site:demo:shell:menu", "site:gone", "site:demo:shell:gone"] }],
      });
      expect(checkWebsite(root).approvals).toEqual([
        "site:gone (approval by Example Pay): no such text",
        "site:demo:shell:gone (approval by Example Pay): no such text",
      ]);
    });
  });
});

/** UAE-G360: a renamed key keeps its translation; it never silently falls back to English. */
describe("i18n:check --base (translations lost on a rename)", () => {
  const before = {
    english: { "promo.offers": "Offers", "promo.off": "Off" },
    messages: { "promo.offers": "عروض", "promo.off": "خصم" },
  };

  it("fails when a key's English moved to a new key and its translation was dropped", () => {
    const after = {
      english: { "promo.offerWord": { one: "Offer", other: "Offers" }, "promo.off": "Off" },
      messages: { "promo.off": "خصم" },
    };
    expect(translationsLostOnRename(before, after)).toEqual([
      "promo.offerWord: renamed from promo.offers, whose translation was dropped; move it to promo.offerWord",
    ]);
  });

  it("passes when the translation moved with the key", () => {
    const after = {
      english: { "promo.offerWord": { one: "Offer", other: "Offers" }, "promo.off": "Off" },
      messages: { "promo.offerWord": { other: "عروض" }, "promo.off": "خصم" },
    };
    expect(translationsLostOnRename(before, after)).toEqual([]);
  });

  it("passes when a key is simply removed (no new key with its wording)", () => {
    const after = { english: { "promo.off": "Off" }, messages: { "promo.off": "خصم" } };
    expect(translationsLostOnRename(before, after)).toEqual([]);
  });
});
