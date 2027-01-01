import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  createTranslator,
  englishTranslator,
  formatMessage,
  getTranslator,
  loadMessages,
  messageFilesFor,
  withoutBidiIsolates,
} from "./messages";
import pendingList from "./translations-pending.json";

/** Texts still waiting for their translation, per language (the owner's content list). */
const PENDING = Object.fromEntries(
  Object.entries(pendingList).filter(([key]) => key !== "$comment"),
) as Record<string, { site?: string[] }>;

/** Every language file next to English (`src/messages/<locale>.json`). */
const MESSAGE_DIR = path.resolve(__dirname, "../../messages");
const LANGUAGE_FILES = readdirSync(MESSAGE_DIR)
  .filter((name) => name.endsWith(".json") && name !== "en.json")
  .map((name) => ({
    locale: name.replace(/\.json$/, ""),
    messages: JSON.parse(readFileSync(path.join(MESSAGE_DIR, name), "utf8")) as Record<string, unknown>,
  }));

/** A note about the file itself (e.g. "draft translation"), not a message. */
const isFileNote = (key: string) => key === "$comment";

const slotNames = (value: unknown) =>
  [...new Set([...JSON.stringify(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

describe("message files", () => {
  it("finds the language files", () => {
    expect(LANGUAGE_FILES.map((file) => file.locale)).toContain("ar");
    expect(LANGUAGE_FILES.map((file) => file.locale)).toContain("fr");
  });

  it.each([{ locale: "en", messages: en as Record<string, unknown> }, ...LANGUAGE_FILES])(
    "$locale: no message syntax the website does not read (a shopper would see it as code)",
    ({ messages }) => {
      const foreign = /\{\s*\w+\s*,\s*(?:plural|select|selectordinal|number|date|time)\b/;
      const found = Object.entries(messages).filter(([, value]) => foreign.test(JSON.stringify(value)));
      expect(found.map(([key]) => key)).toEqual([]);
    },
  );

  it("French (draft) reads its own wording with French plural rules", () => {
    // Read the French file directly: which languages a market serves comes from the backend.
    const fr = LANGUAGE_FILES.find((file) => file.locale === "fr")!.messages;
    const t = createTranslator("fr", fr as Parameters<typeof createTranslator>[1]);
    expect(t("home")).toBe("Accueil");
    // French "one" covers 0 and 1.
    expect(t("catalog.productCount", { count: 0 })).toBe("0 produit");
    expect(t("catalog.productCount", { count: 1 })).toBe("1 produit");
    expect(t("catalog.productCount", { count: 2 })).toBe("2 produits");
  });

  it.each(LANGUAGE_FILES)("$locale.json has no key English does not define", ({ messages }) => {
    // A key a language leaves out reads English until the translation pack brings it (AGENTS.md
    // rule 7); `npm run i18n:check` lists those, and a missing translation never fails here.
    // A key English does not define (renamed in English only) would lose its translation.
    // A `$comment` note about the file is allowed.
    expect(Object.keys(messages).filter((key) => !(key in en) && !isFileNote(key))).toEqual([]);
  });

  it.each(LANGUAGE_FILES)("$locale.json uses the same {slots} as English", ({ locale, messages }) => {
    const english = en as Record<string, unknown>;
    for (const [key, value] of Object.entries(messages)) {
      if (!(key in english)) continue;
      const own = slotNames(value);
      const reference = slotNames(english[key]);
      // A plural form may say the number in words ("منتج واحد"): {count} is optional there.
      const plural = typeof value === "object" && value !== null;
      const comparable = (names: string[]) => (plural ? names.filter((name) => name !== "count") : names);
      // promo.viewAllBenefits: the Arabic wording names the link itself ({label}).
      if (key === "promo.viewAllBenefits" && locale === "ar") continue;
      expect(comparable(own), `${locale}: ${key}`).toEqual(comparable(reference));
    }
  });

  it.each(LANGUAGE_FILES)("$locale.json plural entries have an `other` form", ({ locale, messages }) => {
    for (const [key, value] of Object.entries(messages)) {
      if (typeof value === "object" && value !== null) {
        expect((value as Record<string, unknown>).other, `${locale}: ${key}`).toEqual(expect.any(String));
      }
    }
  });
});

describe("loading and formatting", () => {
  it("loads a locale's file over English", async () => {
    const messages = await loadMessages("ar");
    expect(messages.home).toBe("الرئيسية");
    // A text still waiting for its translation (the owner's list) reads the English wording.
    const english = await loadMessages("en");
    const waiting = Object.entries(PENDING).flatMap(([locale, files]) =>
      (files.site ?? []).map((key) => ({ locale, key })),
    );
    // The lists may be empty once every text is translated (2026-12-20): then nothing waits.
    for (const { locale, key } of waiting) {
      expect((await loadMessages(locale))[key], `${locale}: ${key}`).toEqual(english[key]);
    }
  });

  it("unknown locales read the default language", async () => {
    const t = await getTranslator("xx");
    expect(t("home")).toBe("Home");
  });

  it("fills placeholders", async () => {
    const t = await getTranslator("ar");
    expect(t("listing.pageTitle", { title: "العود", page: 2 })).toBe("العود – صفحة 2");
    expect(englishTranslator("listing.metaDescription", { title: "Oud", brand: "Swiss Arabian" })).toBe(
      "Shop Oud at Swiss Arabian: browse the full range of fragrances online.",
    );
    // A value that is not given stays visible rather than vanishing.
    expect(englishTranslator("listing.pageTitle", { title: "Oud" })).toBe("Oud – Page {page}");
  });

  it("chooses plural forms by the language's rules", async () => {
    expect(englishTranslator("catalog.productCount", { count: 1 })).toBe("1 product");
    expect(englishTranslator("catalog.productCount", { count: 0 })).toBe("0 products");
    expect(englishTranslator("catalog.productCount", { count: 5 })).toBe("5 products");
    const t = await getTranslator("ar");
    expect(t("catalog.productCount", { count: 0 })).toBe("لا توجد منتجات");
    expect(t("catalog.productCount", { count: 1 })).toBe("منتج واحد");
    expect(t("catalog.productCount", { count: 2 })).toBe("منتجان");
    expect(t("catalog.productCount", { count: 3 })).toBe("3 منتجات");
    expect(t("catalog.productCount", { count: 11 })).toBe("11 منتجًا");
    expect(t("catalog.productCount", { count: 100 })).toBe("100 منتج");
  });

  it("writes a plural's count in the page's number format with Latin digits", async () => {
    expect(englishTranslator("catalog.productCount", { count: 1234 })).toBe("1,234 products");
    const t = await getTranslator("ar");
    expect(t("catalog.productCount", { count: 3 })).toBe("3 منتجات");
    expect(t("catalog.productCount", { count: 1234 })).not.toMatch(/[٠-٩]/);
  });

  it("reads a regional language over its base language", () => {
    expect(messageFilesFor("fr-ca")).toEqual(["fr", "fr-ca"]);
    expect(messageFilesFor("pt-br")).toEqual(["pt", "pt-br"]);
    expect(messageFilesFor("ar")).toEqual(["ar"]);
  });

  it("falls back to English, then to the key", () => {
    const t = createTranslator("fr", { home: "Accueil" });
    expect(t("home")).toBe("Accueil");
    expect(t("tryAgain")).toBe("Try again");
    expect(formatMessage("fr", {}, "no.such.key")).toBe("no.such.key");
  });
});

/** UAE-G922: a value inside an Arabic sentence kept its order only by luck ("+965…" read reordered). */
describe("bidi isolation of values", () => {
  const messages = { note: "يُستخدم الرقم الأساسي ({phone}).", hi: "Hi {name}", n: { one: "{count} item", other: "{count} items" } };

  // Written as escapes: the marks are invisible.
  it("wraps a value that can reorder in a first-strong isolate on right-to-left pages", () => {
    expect(formatMessage("ar", messages, "note", { phone: "+965 5000 0101" })).toBe(
      "يُستخدم الرقم الأساسي (\u2068+965 5000 0101\u2069).",
    );
    expect(formatMessage("ar", messages, "hi", { name: "sara@example.com" })).toBe("Hi \u2068sara@example.com\u2069");
  });

  it("does not wrap a phrase of wrapped parts again: it would read left to right", () => {
    const parts = "\u20682:00 م\u2069–\u20684:00 م\u2069";
    expect(formatMessage("ar", messages, "hi", { name: parts })).toBe(`Hi ${parts}`);
    expect(formatMessage("ar", messages, "hi", { name: `SA-1 ${parts}` })).toBe(`Hi \u2068SA-1 ${parts}\u2069`);
  });

  it("leaves plain numbers and Arabic-only values as they are", () => {
    expect(formatMessage("ar", messages, "n", { count: 3 })).toBe("3 items");
    expect(formatMessage("ar", messages, "hi", { name: "سارة" })).toBe("Hi سارة");
  });

  it("leaves left-to-right pages and empty values as they were", () => {
    expect(formatMessage("en", messages, "hi", { name: "Sara" })).toBe("Hi Sara");
    expect(formatMessage("ar", messages, "hi", { name: "" })).toBe("Hi ");
  });

  it("can take the marks out again for text sent to a server", () => {
    expect(withoutBidiIsolates(formatMessage("ar", messages, "hi", { name: "Oud 01" }))).toBe("Hi Oud 01");
  });
});
