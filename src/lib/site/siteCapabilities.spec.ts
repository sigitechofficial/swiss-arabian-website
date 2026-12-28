// @vitest-environment node
import { createHmac } from "node:crypto";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shopifyLegacyRedirect } from "@/lib/seo/shopifyLegacyRedirects";
import { CMS_HOME_SECTION_TYPES } from "@/features/cms/registry/homeSectionTypes";
import {
  LINKABLE_SITE_PAGES,
  SITE_ADDRESSES,
  SITE_ADDRESSES_WITH_MORE,
  buildSiteCapabilityReport,
  sendSiteCapabilityReport,
  signedSiteCapabilityReport,
  siteBuildId,
} from "./siteCapabilities";

const SECRET = "s".repeat(40);
const NOW = new Date("2026-12-14T12:00:00.000Z");

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Every fixed page path of the site tree (route groups like `(shop)` dropped). */
function sitePagePaths(): Set<string> {
  const root = join(process.cwd(), "src/app/[site]/[locale]");
  const out = new Set<string>(["/"]);
  const walk = (dir: string, path: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) continue;
      if (name.startsWith("[")) continue;
      const next = name.startsWith("(") ? path : `${path}/${name}`;
      if (existsSync(join(full, "page.tsx"))) out.add(next || "/");
      walk(full, next);
    }
  };
  walk(root, "");
  return out;
}

/** Folders right above a variable part (`/offers` for `/offers/[code]`), the first of each address only. */
function variableParents(): string[] {
  const root = join(process.cwd(), "src/app/[site]/[locale]");
  const out = new Set<string>();
  const walk = (dir: string, path: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (!statSync(full).isDirectory()) continue;
      if (name.startsWith("[")) out.add(path);
      else walk(full, name.startsWith("(") ? path : `${path}/${name}`);
    }
  };
  walk(root, "");
  return [...out].sort();
}

describe("buildSiteCapabilityReport", () => {
  it("reports this build's brand, its feature switches, the home sections it shows and its pages", () => {
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "swiss_arabian");
    const report = buildSiteCapabilityReport(NOW);
    expect(report).toMatchObject({ brandCode: "SWISS_ARABIAN", reportedAt: NOW.toISOString() });
    expect(report.features.subscriptions).toBe(true);
    expect(report.homeSectionTypes).toEqual([...CMS_HOME_SECTION_TYPES].sort());
    expect(report.homeSectionTypes).toContain("SUBSCRIPTION_PLANS_SHOWCASE");
    expect(report.sitePages).toContain("/subscriptions");
  });

  it("lists only pages that exist in the site", () => {
    const pages = sitePagePaths();
    expect(LINKABLE_SITE_PAGES.filter((path) => !pages.has(path))).toEqual([]);
  });

  it("names every page folder of the site, so no working link is taken for a dead one (601)", () => {
    expect([...SITE_ADDRESSES].sort()).toEqual([...sitePagePaths()].sort());
    // Folders with a variable part, without the ones the backend knows by itself.
    const known = ["/products", "/collections", "/categories", "/pages", "/policies", "/blog"];
    // The old account links with a code behind them (/account/reset/…) have no folder: the site sends them on.
    const sentOn = ["/account/activate", "/account/recover", "/account/reset"];
    expect(variableParents().filter((path) => !known.includes(path))).toEqual([...SITE_ADDRESSES_WITH_MORE].filter((path) => !(sentOn as string[]).includes(path)).sort());
    for (const path of sentOn) expect(shopifyLegacyRedirect(`${path}/1/abc`)).toBeTruthy();
  });

  it("reports the brand's old Shopify addresses, and no page of a part that is off (601)", () => {
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
    const sa = buildSiteCapabilityReport(NOW).addresses;
    expect(sa.old["/pages/about-us"]).toBe("/our-story");
    expect(sa.old["/account/login"]).toBe("/login");
    expect(sa.oldPolicies["/return-policy"]).toBe("REFUND");
    expect(sa.marketFolders).toContain("uae");
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SAPIL");
    const report = buildSiteCapabilityReport(NOW);
    expect(report.addresses).toMatchObject({ oldPolicies: {}, marketFolders: [] });
    // Only what Shopify gives every store.
    expect(Object.keys(report.addresses.old).every((path) => path.startsWith("/account/"))).toBe(true);
    for (const [feature, path] of [["subscriptions", "/subscriptions"], ["blog", "/blog"], ["storeLocator", "/store-locator"]] as const)
      expect(report.addresses.fixed.includes(path)).toBe(report.features[feature]);
  });

  it("uses the deployed image tag or commit as the build id, else 'local'", () => {
    expect(siteBuildId({ imageTag: "web:42", commitSha: "abc" } as never)).toBe("web:42");
    expect(siteBuildId({ imageTag: "", commitSha: "abc1234" } as never)).toBe("abc1234");
    expect(siteBuildId({ imageTag: "", commitSha: "" } as never)).toBe("local");
  });
});

describe("signedSiteCapabilityReport", () => {
  it('signs "capabilities.<timestamp>.<body>" with the shared secret (the backend checks the same)', () => {
    const { body, headers } = signedSiteCapabilityReport(SECRET, NOW);
    const timestamp = String(Math.floor(NOW.getTime() / 1000));
    expect(headers["x-site-timestamp"]).toBe(timestamp);
    expect(headers["x-site-signature"]).toBe(
      `v1=${createHmac("sha256", SECRET).update(`capabilities.${timestamp}.${body}`).digest("hex")}`,
    );
  });
});

describe("sendSiteCapabilityReport", () => {
  it("sends nothing when reporting is not set up (no secret)", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", "");
    const fetchImpl = vi.fn();
    expect(await sendSiteCapabilityReport({ fetchImpl })).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts the signed report to the backend and retries a failure", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    vi.stubEnv("API_BASE_URL", "http://backend.test");
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const log = { info: vi.fn(), warn: vi.fn() };
    expect(await sendSiteCapabilityReport({ fetchImpl, retryDelaysMs: [0], log })).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[1]!;
    expect(url).toBe("http://backend.test/storefront/site-capabilities");
    expect((init as RequestInit).method).toBe("POST");
    expect(JSON.parse(String((init as RequestInit).body))).toMatchObject({ brandCode: "SWISS_ARABIAN" });
  });

  it("sends the report without the addresses to a backend that does not know them yet (601)", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    vi.stubEnv("API_BASE_URL", "http://backend.test");
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 400 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const log = { info: vi.fn(), warn: vi.fn() };
    expect(await sendSiteCapabilityReport({ fetchImpl, retryDelaysMs: [], log })).toBe(true);
    const sent = fetchImpl.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)));
    expect(sent.map((body) => "addresses" in body)).toEqual([true, false]);
    // Refused without them as well: given up, never a circle.
    const refusing = vi.fn().mockResolvedValue(new Response("{}", { status: 400 }));
    expect(await sendSiteCapabilityReport({ fetchImpl: refusing, retryDelaysMs: [0, 0], log })).toBe(false);
    expect(refusing).toHaveBeenCalledTimes(2);
  });

  it("does not retry a refusal (4xx)", async () => {
    vi.stubEnv("SITE_REVALIDATE_SECRET", SECRET);
    vi.stubEnv("API_BASE_URL", "http://backend.test");
    vi.stubEnv("NEXT_PUBLIC_STOREFRONT_BRAND_CODE", "SWISS_ARABIAN");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    const log = { info: vi.fn(), warn: vi.fn() };
    expect(await sendSiteCapabilityReport({ fetchImpl, retryDelaysMs: [0, 0], log })).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
