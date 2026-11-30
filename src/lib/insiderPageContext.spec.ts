import { describe, expect, it } from "vitest";
import { insiderLanguageCode, insiderPageContext } from "./insiderPageContext";

describe("insiderLanguageCode", () => {
  it("pairs the page's language with the market's country", () => {
    expect(insiderLanguageCode("ar", "AE")).toBe("ar_AE");
    expect(insiderLanguageCode("en", "kw")).toBe("en_KW");
    expect(insiderLanguageCode("fr", "QA")).toBe("fr_QA");
    // The market's country wins over the locale's own region.
    expect(insiderLanguageCode("en-us", "AE")).toBe("en_AE");
  });

  it("without a market country, uses the locale's region, then its formatting region", () => {
    expect(insiderLanguageCode("en-us", null)).toBe("en_US");
    expect(insiderLanguageCode("en", null)).toBe("en_GB");
    expect(insiderLanguageCode("ar", null)).toBe("ar");
  });
});

describe("insiderPageContext", () => {
  it("keeps only a valid currency code", () => {
    expect(insiderPageContext({ locale: "ar", countryCode: "KW", currency: "kwd" })).toEqual({
      language: "ar_KW",
      currency: "KWD",
    });
    expect(insiderPageContext({ locale: "en", countryCode: "AE", currency: null }).currency).toBeNull();
    expect(insiderPageContext({ locale: "en", countryCode: "AE", currency: "<script>" }).currency).toBeNull();
  });

  it("never writes a malformed language into the page", () => {
    expect(insiderPageContext({ locale: "</script>", countryCode: null }).language).toBe("");
  });
});
