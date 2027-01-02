import { createHmac } from "node:crypto";
// Constants only (never "@brand-ui", which loads every brand component into instrumentation).
import { HOME_SECTION_TYPES } from "@brand-ui/home-sections";
import { brandFeatureEnabled, brandFeatures, featureForPath } from "@/lib/brand/features";
import { buildBrandCode } from "@/lib/brand/publicEnv";
import { getDeploymentMeta } from "@/lib/config/deploymentMeta";
import { apiBaseUrl } from "@/lib/config/runtime";
import { shopifyLegacyAddresses } from "@/lib/seo/shopifyLegacyRedirects";
import { backendGateHeaders } from "./edge";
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

/**
 * Every address of this website with no variable part, and the addresses with more pages behind them (601): the backend
 * leaves out links that lead nowhere, so a page missing here would lose its links. The test compares both lists with
 * the page folders. Products, collections, categories, text pages and policies are the backend's own and not listed.
 */
export const SITE_ADDRESSES = [
  "/", "/account", "/account/addresses", "/account/employee-benefits", "/account/membership", "/account/orders",
  "/account/payments", "/account/profile", "/account/returns", "/account/reviews", "/account/rewards", "/account/saved",
  "/account/security", "/account/subscription", "/account/wishlist", "/become-a-sales-partner", "/blog",
  "/card-designs", "/cart", "/checkout", "/checkout/payment/cancel", "/checkout/payment/paymob",
  "/checkout/payment/stripe", "/checkout/payment/success", "/collections", "/contact", "/faq", "/forgot-password",
  "/join-our-team", "/login", "/newsletter/confirm", "/newsletter/unsubscribe", "/our-story",
  "/payments/amwal/return", "/payments/tabby/return", "/payments/tamara/return", "/payments/telr/return", "/policies",
  "/preview/design-2", "/preview/design-2/account", "/preview/design-2/cart", "/preview/design-2/checkout", "/preview/design-2/collections",
  "/preview/design-2/contact", "/preview/design-2/products", "/preview/home", "/products", "/r", "/register", "/reset-password", "/return-terms", "/reviews", "/search",
  "/search-alerts/stop", "/shop-unavailable", "/stock-alerts/stop", "/store-locator", "/subscriptions", "/track", "/track-with-courier",
  "/unsubscribe", "/verify",
] as const;
export const SITE_ADDRESSES_WITH_MORE = [
  "/account/activate", "/account/orders", "/account/recover", "/account/reset", "/account/subscription", "/blog/author", "/blog/p", "/blog/tag", "/blog/topic", "/early-access",
  "/lp", "/offers", "/order-confirmation", "/preview/design-2/collections", "/preview/design-2/policies", "/preview/design-2/products", "/products/p", "/review", "/store-locator", "/subscriptions", "/track",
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
  addresses: {
    fixed: string[];
    below: string[];
    old: Record<string, string>;
    oldPolicies: Record<string, string>;
    marketFolders: string[];
  };
};

/** This build's id: the image tag or commit when deployed, else "local". */
export function siteBuildId(meta = getDeploymentMeta()): string {
  return (meta.imageTag || meta.commitSha || "local").slice(0, 128);
}

export function buildSiteCapabilityReport(now = new Date()): SiteCapabilityReport {
  const features = brandFeatures();
  const inThisBuild = (path: string) => {
    const feature = featureForPath(path);
    return feature === null || brandFeatureEnabled(feature, features);
  };
  return {
    brandCode: buildBrandCode(),
    buildId: siteBuildId(),
    reportedAt: now.toISOString(),
    features: { ...features },
    homeSectionTypes: [...HOME_SECTION_TYPES].sort(),
    sitePages: LINKABLE_SITE_PAGES.filter(inThisBuild),
    // The designs each page has in this build (Website → Page designs offers only these). The
    // backend must know the field before a website sends it (backend deployed first).
    pageDesigns: buildPageDesigns(),
    // The addresses this build answers, and the old Shopify ones it sends on (601; same deploy order).
    addresses: {
      fixed: SITE_ADDRESSES.filter(inThisBuild),
      below: SITE_ADDRESSES_WITH_MORE.filter(inThisBuild),
      ...shopifyLegacyAddresses(buildBrandCode()),
    },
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
export function signedSiteCapabilityReport(secret: string, now = new Date(), withAddresses = true) {
  const report: Partial<SiteCapabilityReport> = buildSiteCapabilityReport(now);
  if (!withAddresses) delete report.addresses;
  const body = JSON.stringify(report);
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
  let withAddresses = true;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    try {
      const { body, headers } = signedSiteCapabilityReport(secret, new Date(), withAddresses);
      const res = await fetchImpl(`${base}/storefront/site-capabilities`, {
        method: "POST",
        headers: { ...headers, ...backendGateHeaders() },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        log.info("[site-capabilities] reported to the backend");
        return true;
      }
      log.warn(`[site-capabilities] backend answered HTTP ${res.status}`);
      // A backend from before the addresses (601) refuses the report as a whole: the rest of it still counts.
      if (res.status === 400 && withAddresses) {
        withAddresses = false;
        attempt -= 1;
        continue;
      }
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
