import { describe, expect, it } from "vitest";
import type { LocaleConfig } from "@/lib/i18n/locales";
import {
  configuredLanguageOptions,
  marketLanguageOptions,
} from "./marketLanguageOptions";

const language = (locale: string, isDefault = false, displayName: string | null = null) => ({
  locale,
  languageCode: locale.split("-")[0]!,
  displayName,
  isDefault,
});

/** A market as the backend lists it: its rows, and its one ordered list of website languages. */
const market = (siteLanguages: string[], languages = siteLanguages.map((code, i) => language(code, i === 0))) => ({
  siteLanguages,
  languages,
});

const EN_AR: LocaleConfig = { locales: ["en", "ar"], defaultLocale: "en" };

describe("language picker", () => {
  it("falls back to the page market's languages, named in themselves", () => {
    expect(configuredLanguageOptions(EN_AR)).toEqual([
      { id: "en", label: "English", lang: "en" },
      { id: "ar", label: "العربية", lang: "ar" },
    ]);
    expect(marketLanguageOptions(null, null, EN_AR)).toEqual(configuredLanguageOptions(EN_AR));
    expect(marketLanguageOptions(market(["de"]), null, EN_AR)).toEqual(
      configuredLanguageOptions(EN_AR),
    );
  });

  it("lists the market's languages the website can show, its default first", () => {
    expect(
      marketLanguageOptions(market(["ar", "en", "fr", "de"]), null, EN_AR).map((option) => option.id),
    ).toEqual(["ar", "en", "fr"]);
  });

  it("follows the backend's order, never re-sorting the market's rows (UAE-G458)", () => {
    // The rows say Arabic is the default, but the backend's list (what every other part of the
    // website uses) puts English first: the picker follows the list.
    const rows = [language("ar-sa", true, "Arabic"), language("en-us", false, "English")];
    expect(marketLanguageOptions(market(["en", "ar"], rows), null, EN_AR).map((o) => o.id)).toEqual(["en", "ar"]);
  });

  it("an English-only market still lists the page's own language", () => {
    expect(marketLanguageOptions(market(["en"]), "en", EN_AR).map((o) => o.id)).toEqual(["en"]);
    expect(marketLanguageOptions(market(["en"]), "ar", EN_AR).map((o) => o.id)).toEqual([
      "en",
      "ar",
    ]);
  });
});
