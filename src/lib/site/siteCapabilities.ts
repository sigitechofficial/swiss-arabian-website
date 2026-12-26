import { createHmac } from "node:crypto";
// Constants only (never "@brand-ui", which loads every brand component into instrumentation).
import { HOME_SECTION_TYPES } from "@brand-ui/home-sections";
import { brandFeatureEnabled, brandFeatures, featureForPath } from "@/lib/brand/features";
import { buildBrandCode } from "@/lib/brand/publicEnv";
import { getDeploymentMeta } from "@/lib/config/deploymentMeta";
import { apiBaseUrl } from "@/lib/config/runtime";
import { buildPageDesigns } from "./pageDesigns.core";

/**
 * Site capabilities (subscription plans ↔ website plan, M1): this build tells the backend what it
 * carries (its brand's feature switches, the home section types it shows, its site pages), so the admin
 * offers staff only what this website can show. Signed with SITE_REVALIDATE_SECRET, the secret the
 * backend already uses for refresh calls, with its own purpose prefix (`capabilities.`).
 */

/** Shopper pages a menu or a link can point to (feature pages are listed only when the build has them). */
export const LINKABLE_SITE_PAGES = [
  "/",
  "/products",
  "/collections",
  "/search",
  "/cart",
  "/subscriptions",
  "/store-locator",
  "/blog",
  "/our-story",
  "/reviews",
  "/faq",
  "/contact",
  "/track",
  "/return-terms",
  "/account",
] as const;

export const SITE_CAPABILITIES_REPORT_INTERVAL_MS = 6 * 60 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;
const TIMEOUT_MS = 5_000;
const RETRY_DELAYS_MS = [5_000, 30_000];

export type SiteCapabilityReport = {
  brandCode: string;
  buildId: string;
  reportedAt: string;
  features: Record<string, boolean>;
  homeSectionTypes: string[];
  sitePages: string[];
  pageDesigns: Record<string, number[]>;
};

/** This build's id: the image tag or commit when deployed, else "local". */
export function siteBuildId(meta = getDeploymentMeta()): string {
  return (meta.imageTag || meta.commitSha || "local").slice(0, 128);
}

export function buildSiteCapabilityReport(now = new Date()): SiteCapabilityReport {
  const features = brandFeatures();
  return {
    brandCode: buildBrandCode(),
    buildId: siteBuildId(),
    reportedAt: now.toISOString(),
    features: { ...features },
    homeSectionTypes: [...HOME_SECTION_TYPES].sort(),
    sitePages: LINKABLE_SITE_PAGES.filter((path) => {
      const feature = featureForPath(path);
      return feature === null || brandFeatureEnabled(feature, features);
    }),
    // The designs each page has in this build (Website → Page designs offers only these). The
    // backend must know the field before a website sends it (backend deployed first).
    pageDesigns: buildPageDesigns(),
  };
}

/** `v1=<hex HMAC-SHA256 of "capabilities.<timestamp>.<body>">`, as the backend checks it. */
export function siteCapabilitiesSignature(secret: string, timestamp: string, body: string): string {
  return `v1=${createHmac("sha256", secret).update(`capabilities.${timestamp}.${body}`).digest("hex")}`;
}

/** The secret, or null when reporting is not set up (local without the secret: nothing is sent). */
export function siteCapabilitiesSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const secret = env.SITE_REVALIDATE_SECRET?.trim() ?? "";
  return secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

/** The report as a signed body and headers (for the push and for the pull route's answer). */
export function signedSiteCapabilityReport(secret: string, now = new Date()) {
  const body = JSON.stringify(buildSiteCapabilityReport(now));
  const timestamp = String(Math.floor(now.getTime() / 1000));
  return {
    body,
    headers: {
      "content-type": "application/json",
      "x-site-timestamp": timestamp,
      "x-site-signature": siteCapabilitiesSignature(secret, timestamp, body),
    },
  };
}

type Fetch = typeof fetch;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sends the report to the backend; retried twice, then logged (the next interval tries again). */
export async function sendSiteCapabilityReport(
  options: { fetchImpl?: Fetch; retryDelaysMs?: number[]; log?: Pick<Console, "info" | "warn"> } = {},
): Promise<boolean> {
  const { fetchImpl = fetch, retryDelaysMs = RETRY_DELAYS_MS, log = console } = options;
  const secret = siteCapabilitiesSecret();
  const base = apiBaseUrl();
  if (!secret || !base || !buildBrandCode()) return false;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    try {
      const { body, headers } = signedSiteCapabilityReport(secret);
      const res = await fetchImpl(`${base}/storefront/site-capabilities`, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        log.info("[site-capabilities] reported to the backend");
        return true;
      }
      log.warn(`[site-capabilities] backend answered HTTP ${res.status}`);
      if (res.status >= 400 && res.status < 500) return false;
    } catch (error) {
      log.warn(`[site-capabilities] report failed: ${(error as Error).message}`);
    }
    const delay = retryDelaysMs[attempt];
    if (delay !== undefined) await wait(delay);
  }
  return false;
}

let started = false;

/** Reports now and every 6 hours (once per server process). */
export function startSiteCapabilityReports(): void {
  if (started) return;
  started = true;
  void sendSiteCapabilityReport();
  const timer = setInterval(() => void sendSiteCapabilityReport(), SITE_CAPABILITIES_REPORT_INTERVAL_MS);
  timer.unref?.();
}
