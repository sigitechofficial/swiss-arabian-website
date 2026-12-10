import { beforeEach, describe, expect, it, vi } from "vitest";

const sharedMarket = vi.fn<() => Promise<string | null>>(async () => null);
vi.mock("@/lib/seo/serverMarket", () => ({ sharedAddressMarketCode: () => sharedMarket() }));
const permanentRedirect = vi.fn((to: string) => {
  throw new Error(`308 ${to}`);
});
vi.mock("next/navigation", () => ({
  permanentRedirect: (to: string) => permanentRedirect(to),
  redirect: (to: string) => {
    throw new Error(`307 ${to}`);
  },
}));

const { pageAddress, permanentPageRedirect, temporaryPageRedirect } = await import("./pageRedirect");
import type { LocaleConfig } from "./locales";

const EN_AR: LocaleConfig = { locales: ["en", "ar"], defaultLocale: "en" };

beforeEach(() => sharedMarket.mockReset().mockResolvedValue(null));

describe("page redirects keep the market and language (UAE-G936)", () => {
  it("adds only the language on a market's own website", async () => {
    expect(await pageAddress("/products/oud", "en", EN_AR)).toBe("/products/oud");
    expect(await pageAddress("/products/oud", "ar", EN_AR)).toBe("/ar/products/oud");
    expect(await pageAddress("/", "ar", EN_AR)).toBe("/ar");
  });

  it("stays in the shared address's market segment", async () => {
    sharedMarket.mockResolvedValue("KWT");
    expect(await pageAddress("/products/oud", "ar", EN_AR)).toBe("/~KWT/ar/products/oud");
    expect(await pageAddress("/our-story", "en", EN_AR)).toBe("/~KWT/our-story");
    expect(await pageAddress("/", "en", EN_AR)).toBe("/~KWT");
  });

  it("keeps the query after the market and language", async () => {
    sharedMarket.mockResolvedValue("GLOBAL");
    expect(await pageAddress("/collections/oud?page=2", "ar", EN_AR)).toBe("/~GLOBAL/ar/collections/oud?page=2");
  });

  it("redirects permanently or temporarily to that address", async () => {
    sharedMarket.mockResolvedValue("GLOBAL");
    await expect(permanentPageRedirect("/stores/dubai", "en", EN_AR)).rejects.toThrow("308 /~GLOBAL/stores/dubai");
    await expect(temporaryPageRedirect("/our-story", "en", EN_AR)).rejects.toThrow("307 /~GLOBAL/our-story");
  });
});

describe("every page redirect goes through pageRedirect (UAE-G936)", () => {
  it("no other module imports redirect or permanentRedirect from next/navigation", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const path = await import("node:path");
    const root = path.resolve(__dirname, "../..");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const file = path.join(dir, name);
        if (statSync(file).isDirectory()) walk(file);
        else if (/\.tsx?$/.test(name) && !/\.spec\.tsx?$/.test(name) && !file.endsWith(path.join("i18n", "pageRedirect.ts"))) {
          const text = readFileSync(file, "utf8");
          if (/import\s*\{[^}]*\b(redirect|permanentRedirect)\b[^}]*\}\s*from\s*["']next\/navigation["']/.test(text)) {
            offenders.push(path.relative(root, file));
          }
        }
      }
    };
    walk(root);
    // A redirect built with withLocalePrefix alone drops the `/~MARKET` segment: use
    // permanentPageRedirect / temporaryPageRedirect from src/lib/i18n/pageRedirect.ts.
    expect(offenders).toEqual([]);
  });
});
