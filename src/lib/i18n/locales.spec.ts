import { afterEach, describe, expect, it, vi } from "vitest";
import {
  baseLanguage,
  otherLanguageAttrs,
  DEFAULT_LOCALE,
  dir,
  intlLocale,
  isLocale,
  isRtl,
  localeDisplayName,
  languageNameIn,
  localeMeta,
  localeScript,
  LOCALES,
  matchLocale,
  toLocale,
  MESSAGE_LOCALES,
  localeConfigFromMarket,
  fallbackLocaleConfig,
  servesLocale,
  matchServedLocale,
} from "./locales";
import { readdirSync } from "node:fs";
import { messageLocaleFiles } from "./messageLocaleFiles";
import { join } from "node:path";

describe("locale configuration", () => {
  it("knows every language it has a message file for; English is the fallback", () => {
    expect(LOCALES).toEqual(["en", "ar", "fr"]);
    expect(DEFAULT_LOCALE).toBe("en");
    const files = readdirSync(join(process.cwd(), "src", "messages"))
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.replace(/\.json$/, ""))
      .sort();
    expect([...MESSAGE_LOCALES].sort()).toEqual(files);
  });

  it("reads the list from the brand's message files, the reference language first (no list in code)", () => {
    const root = process.cwd();
    expect(messageLocaleFiles(root, "swiss-arabian")).toEqual(["en", "ar", "fr"]);
    // Sapil has wording of its own: a language needs its site file and Sapil's folder.
    const sapil = readdirSync(join(root, "src", "brands", "sapil", "i18n", "messages"));
    expect(messageLocaleFiles(root, "sapil")).toEqual(["en", ...["ar", "fr"].filter((code) => sapil.includes(code))]);
  });

  it("validates codes against the configured list", () => {
    expect(isLocale("ar")).toBe(true);
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(toLocale("AR")).toBe("ar");
    expect(toLocale("de")).toBe("en");
  });

  it("matches API language codes by base language", () => {
    expect(matchLocale("ar-SA")).toBe("ar");
    expect(matchLocale("EN_us")).toBe("en");
    expect(matchLocale("fr-CA")).toBe("fr");
    expect(matchLocale("de")).toBeNull();
    expect(matchLocale("")).toBeNull();
    expect(baseLanguage("ar-AE")).toBe("ar");
  });
});

describe("a market's languages (admin: Markets → languages)", () => {
  it("serves the market's languages the website can show, its default first and unprefixed", () => {
    expect(localeConfigFromMarket(["en-us", "ar"])).toEqual({ locales: ["en", "ar"], defaultLocale: "en" });
    expect(localeConfigFromMarket(["ar", "en-us", "fr-ca", "de"])).toEqual({
      locales: ["ar", "en", "fr"],
      defaultLocale: "ar",
    });
  });

  it("serves the default language alone when the market names none it can show", () => {
    expect(localeConfigFromMarket([])).toEqual(fallbackLocaleConfig());
    expect(localeConfigFromMarket(["de"])).toEqual(fallbackLocaleConfig());
    // French is one of the website's languages: nobody switched it on, so it is not offered.
    expect(MESSAGE_LOCALES).toContain("fr");
    expect(servesLocale(fallbackLocaleConfig(), "fr")).toBe(false);
  });

  describe("outage fallback (no build setting for languages)", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.resetModules();
    });

    it("the default language alone; the retired build settings are ignored", async () => {
      vi.resetModules();
      vi.stubEnv("NEXT_PUBLIC_SHOP_LOCALES", "fr,en");
      vi.stubEnv("NEXT_PUBLIC_DEFAULT_LOCALE", "fr");
      const mod = await import("./locales");
      expect(mod.fallbackLocaleConfig()).toEqual({
        locales: ["en"],
        defaultLocale: "en",
      });
      expect(mod.DEFAULT_LOCALE).toBe("en");
    });
  });

  it("answers which languages a market serves", () => {
    const config = localeConfigFromMarket(["en", "ar"]);
    expect(servesLocale(config, "ar")).toBe(true);
    expect(servesLocale(config, "fr")).toBe(false);
    expect(matchServedLocale(config, "AR-sa")).toBe("ar");
    expect(matchServedLocale(config, "fr")).toBeNull();
  });
});

describe("locale metadata", () => {
  it("takes the direction from the language's locale data: right to left for Arabic, Hebrew, Thaana… scripts", () => {
    for (const code of ["ar", "fa", "ur", "he", "ar-SA", "ckb", "dv", "yi"]) {
      expect(isRtl(code)).toBe(true);
      expect(dir(code)).toBe("rtl");
    }
    for (const code of ["en", "fr", "de", "ku-Latn", "az", "", null, "not a tag!"]) {
      expect(isRtl(code)).toBe(false);
      expect(dir(code)).toBe("ltr");
    }
  });

  it("names the script, which picks the typeface", () => {
    expect(localeScript("ar")).toBe("Arab");
    expect(localeScript("ur")).toBe("Arab");
    expect(localeScript("en")).toBe("Latn");
    expect(localeScript("sr-Latn")).toBe("Latn");
    expect(localeScript("")).toBeNull();
  });

  it("falls back to the script where the runtime has no text info", () => {
    const original = Object.getOwnPropertyDescriptor(Intl.Locale.prototype, "getTextInfo");
    const textInfo = Object.getOwnPropertyDescriptor(Intl.Locale.prototype, "textInfo");
    try {
      Object.defineProperty(Intl.Locale.prototype, "getTextInfo", { value: undefined, configurable: true });
      Object.defineProperty(Intl.Locale.prototype, "textInfo", { get: () => undefined, configurable: true });
      expect(dir("ar")).toBe("rtl");
      expect(dir("he")).toBe("rtl");
      expect(dir("en")).toBe("ltr");
    } finally {
      if (original) Object.defineProperty(Intl.Locale.prototype, "getTextInfo", original);
      else delete (Intl.Locale.prototype as { getTextInfo?: unknown }).getTextInfo;
      if (textInfo) Object.defineProperty(Intl.Locale.prototype, "textInfo", textInfo);
      else delete (Intl.Locale.prototype as { textInfo?: unknown }).textInfo;
    }
  });

  it("gives Intl tags in the house style", () => {
    expect(intlLocale("en")).toBe("en-GB");
    expect(intlLocale("ar")).toBe("ar");
    expect(intlLocale("fr")).toBe("fr");
  });

  it("names each language in itself", () => {
    expect(localeDisplayName("en")).toBe("English");
    expect(localeDisplayName("ar")).toBe("العربية");
    expect(localeMeta("ar")).toEqual({ code: "ar", dir: "rtl", script: "Arab", intl: "ar", name: "العربية" });
  });
});

describe("otherLanguageAttrs (B18-1)", () => {
  it("marks content in another language with its own lang and direction", () => {
    expect(otherLanguageAttrs("en-us", "fr")).toEqual({ lang: "en-US", dir: "ltr" });
    expect(otherLanguageAttrs("ar", "en")).toEqual({ lang: "ar", dir: "rtl" });
    expect(otherLanguageAttrs("en-us", "ar")).toEqual({ lang: "en-US", dir: "ltr" });
  });

  it("adds nothing for the page's own language or an unknown one", () => {
    expect(otherLanguageAttrs("ar-SA", "ar")).toEqual({});
    expect(otherLanguageAttrs("", "ar")).toEqual({});
    expect(otherLanguageAttrs(null, "fr")).toEqual({});
  });
});

describe("languageNameIn", () => {
  it("names a language in the reader's language, as written inside a sentence", () => {
    expect(languageNameIn("en", "fr")).toBe("anglais");
    expect(languageNameIn("en", "ar")).toBe("الإنجليزية");
    expect(languageNameIn("fr", "en")).toBe("French");
  });

  it("falls back to the code for an unknown tag", () => {
    expect(languageNameIn("zz-invalid-tag!", "en")).toBe("ZZ-INVALID-TAG!");
  });
});
