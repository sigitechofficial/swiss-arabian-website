import { beforeEach, describe, expect, it, vi } from "vitest";

/** UAE-G366: Journal page N past the last page is a 404; a failed read is not an empty Journal. */
const state = vi.hoisted(() => ({ fail: false, totalPages: 2 }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/lib/api/apiClient", () => ({
  apiGet: async (path: string) => {
    if (state.fail) throw new Error("blog 503");
    if (path.startsWith("/storefront/blog/journal")) return { heroImage: "", heroImageAlt: "", eyebrow: "", title: "", subtitle: "", seoTitle: "", seoDescription: "" };
    return { items: [], total: state.totalPages * 12, page: 1, pageSize: 12, totalPages: state.totalPages, sections: [] };
  },
}));
vi.mock("@/lib/seo/requestMarket", () => ({
  resolveRequestCatalogMarket: async () => ({ zoneCode: "URD1", contentLanguage: "en", locale: "en" }),
}));
vi.mock("@/lib/brand/featureGate", () => ({ requireBrandFeature: () => undefined }));
vi.mock("@/lib/i18n/serverLocaleConfig", () => ({
  serverLocaleConfig: async () => ({ locales: ["en", "ar"], defaultLocale: "en" }),
}));
vi.mock("@/lib/i18n/routeLocale", () => ({ routeTranslator: async () => ({ locale: "en", t: (k: string) => k }) }));
vi.mock("@/lib/seo/pageSeo", () => ({
  pageMetadata: async () => ({ alternates: { canonical: "/blog", languages: { en: "/blog", ar: "/ar/blog" } } }),
}));
vi.mock("@brand-ui", () => ({ BlogPageView: () => null, CatalogJsonLd: () => null }));
vi.mock("@/lib/i18n/localePath", () => ({ withLocalePrefix: (path: string) => path }));

import { BlogListing, blogListingMetadata } from "./blogListingRoute";

beforeEach(() => {
  state.fail = false;
  state.totalPages = 2;
});

describe("Journal pagination (UAE-G366)", () => {
  it("is a 404 past the last page", async () => {
    await expect(blogListingMetadata(3)).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(BlogListing({ page: 3 })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("gives page 2 its own canonical and no other language", async () => {
    const metadata = await blogListingMetadata(2);
    // Its own canonical, no hreflang; the Journal's feed is named on every page (G1130).
    expect(metadata.alternates).toEqual({
      canonical: "/blog?page=2",
      types: { "application/atom+xml": "/blog/feed" },
    });
  });

  it("fails when the posts cannot be read, instead of an empty Journal", async () => {
    state.fail = true;
    await expect(BlogListing({ page: 1 })).rejects.toThrow("blog 503");
  });
});
