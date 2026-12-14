// @vitest-environment node
import { createHmac } from "node:crypto";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CMS_HOME_SECTION_TYPES } from "@/features/cms/registry/homeSectionTypes";
import {
  LINKABLE_SITE_PAGES,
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
