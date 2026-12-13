import { beforeEach, describe, expect, it, vi } from "vitest";

// O2: the offer page's tab and search result say the offer, in the page's language.
const api = vi.hoisted(() => ({ reply: null as unknown, calls: 0, status: 0 }));
const market = vi.hoisted(() => ({ locale: "en" }));

vi.mock("@/lib/api/apiClient", () => ({
  apiGet: async () => {
    api.calls += 1;
    if (api.status) {
      const { ApiClientError } = await import("@/lib/api/apiError");
      throw new ApiClientError(api.status, "not found");
    }
    return api.reply;
  },
}));
vi.mock("@/lib/seo/requestMarket", () => ({
  resolveRequestCatalogMarket: async () => ({ locale: market.locale, zoneCode: "URD1", market: {} }),
}));
// The shared head helper (brand template, canonical, admin SEO) is tested on its own.
vi.mock("@/lib/seo/pageSeo", () => ({
  pageMetadata: async (input: { path: string; title: string; description?: string }) => ({
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
  }),
}));
vi.mock("@brand-ui", () => ({ OfferPageView: () => null }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import OfferPage, { generateMetadata } from "@/app/[site]/[locale]/(shop)/offers/[code]/page";

const params = (code: string) => ({ params: Promise.resolve({ code: encodeURIComponent(code) }) });

describe("offer page head (O2)", () => {
  beforeEach(() => {
    api.calls = 0;
    api.status = 0;
  });

  it.each([
    ["en", "Any 3 minis 15% off", "Pick any three minis."],
    ["ar", "أي ٣ ميني بخصم ١٥٪", "اختر أي ثلاث قطع ميني."],
    ["fr", "3 minis au choix -15 %", "Choisissez trois minis."],
  ])("%s: the title and description are the offer's own, as the store words them", async (locale, title, short) => {
    market.locale = locale;
    api.reply = { available: true, offer: { publicTitle: title, shortMessage: short, activationType: "AUTOMATIC" } };
    const meta = await generateMetadata(params("QA TEST 3/MINIS"));
    expect(meta.title).toBe(title);
    expect(meta.description).toBe(short);
    expect(meta.alternates?.canonical).toBe("/offers/QA%20TEST%203%2FMINIS");
    expect(meta.robots).toBeUndefined();
  });

  it("an offer only some shoppers can use is not indexed", async () => {
    api.reply = { offer: { publicTitle: "Members' 20% off", activationType: "AUTOMATIC", signInToUse: true } };
    expect((await generateMetadata(params("MEMBERS"))).robots).toEqual({ index: false, follow: true });
    api.reply = { offer: { publicTitle: "Code SAVE10", activationType: "COUPON" } };
    expect((await generateMetadata(params("SAVE10"))).robots).toEqual({ index: false, follow: true });
  });

  it("a missing offer leaves the head to the site and the page answers not found", async () => {
    api.status = 404;
    expect(await generateMetadata(params("GONE"))).toEqual({});
    await expect(OfferPage(params("GONE"))).rejects.toThrow("NOT_FOUND");
  });
});
