import path from "node:path";
import { describe, expect, it } from "vitest";
import { messageLocaleFiles } from "@/lib/i18n/messageLocaleFiles";
import { BRANDS } from "./registry";

/**
 * A brand's own texts in its configuration (name, logo description, default meta description) are
 * per language. Every language the brand's website shows (its message files: `messageLocaleFiles`)
 * has its own text, so a French page never falls back to the English description or logo text.
 */
const root = path.resolve(__dirname, "../../..");

describe("brand configuration texts", () => {
  it.each(Object.values(BRANDS).map((brand) => [brand.code, brand] as const))("%s has every shown language", (_code, brand) => {
    const languages = messageLocaleFiles(root, brand.themeKey);
    const texts = {
      name: brand.name,
      siteName: brand.siteName,
      logoAlt: brand.logo.alt,
      defaultDescription: brand.seo.defaultDescription,
      ...(brand.houseStory
        ? {
            "houseStory.eyebrow": brand.houseStory.eyebrow,
            "houseStory.heading": brand.houseStory.heading,
            "houseStory.body": brand.houseStory.body,
            "houseStory.imageAlt": brand.houseStory.imageAlt,
          }
        : {}),
    };
    const missing = Object.entries(texts).flatMap(([field, text]) =>
      languages.filter((language) => !text[language]).map((language) => `${field}.${language}`),
    );
    expect(languages.length).toBeGreaterThan(1);
    expect(missing).toEqual([]);
  });
});
