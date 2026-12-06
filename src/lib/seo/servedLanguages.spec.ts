import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ home: vi.fn(), pages: vi.fn() }));

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/features/cms/api/cmsContent.service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchPublishedHome: api.home,
}));
vi.mock("@/features/site-pages/api/sitePages.service", () => ({ fetchSitePages: api.pages }));
vi.mock("@/features/site-pages/utils/pickMarketPage", () => ({
  fixedPathForPage: (_pages: unknown, handle: string) => (handle === "faqs" ? "/faq" : null),
}));

import type { SitePageListItem } from "@/features/site-pages/api/sitePages.service";
import {
  homeServedLanguages,
  pageLanguagesFromList,
  servedLocaleConfig,
  sitePageServedLanguages,
} from "./servedLanguages";

/** UAE-G179: hreflang and the sitemap name only languages whose page is published. */
describe("served languages", () => {
  const own = { zoneCode: "URD1", host: null, languages: ["en", "ar"], contentLanguage: (code: string) => `${code}-ae` };

  beforeEach(() => {
    api.home.mockReset();
    api.pages.mockReset();
  });

  it("narrows the market's languages, keeping the default", () => {
    const config = { locales: ["en", "ar"], defaultLocale: "en" };
    expect(servedLocaleConfig(config, ["ar"]).locales).toEqual(["en", "ar"]);
    expect(servedLocaleConfig(config, []).locales).toEqual(["en"]);
    expect(servedLocaleConfig(config, null)).toBe(config);
  });

  it("homepage: a language without a published homepage is left out; a failed read is not", async () => {
    api.home.mockResolvedValue({ page: null, sections: [] });
    expect(await homeServedLanguages(own)).toEqual(["en"]);
    expect(api.home).toHaveBeenCalledWith({ zoneCode: "URD1", languageCode: "ar-ae" });

    api.home.mockResolvedValue({ page: { id: "p" }, sections: [{ id: "s" }] });
    expect(await homeServedLanguages(own)).toEqual(["en", "ar"]);

    api.home.mockRejectedValue(new Error("down"));
    expect(await homeServedLanguages(own)).toEqual(["en", "ar"]);
  });

  it("text pages: the languages the page is published in, at its fixed address too", () => {
    const pages = [
      { kind: "PAGE", handle: "faqs", path: "/pages/faqs", policyType: null, locales: ["en-us"], titles: {}, updatedAt: "" },
      { kind: "POLICY", handle: "refund-policy", path: "/policies/refund-policy", policyType: "REFUND", locales: ["en-us", "ar"], titles: {}, updatedAt: "" },
    ] satisfies SitePageListItem[];
    expect(pageLanguagesFromList(pages, "/faq", ["en", "ar"])).toEqual(["en"]);
    expect(pageLanguagesFromList(pages, "/policies/refund-policy", ["en", "ar"])).toEqual(["en", "ar"]);
    expect(pageLanguagesFromList(pages, "/our-story", ["en", "ar"])).toBeNull();
  });

  it("a fixed address with no market page is in every language; an unreadable list names all", async () => {
    api.pages.mockResolvedValue([]);
    expect(await sitePageServedLanguages("/faq")(own)).toBeNull();
    api.pages.mockRejectedValue(new Error("down"));
    expect(await sitePageServedLanguages("/faq")(own)).toBeNull();
  });
});
