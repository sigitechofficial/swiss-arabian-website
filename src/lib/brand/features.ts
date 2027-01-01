import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { buildBrandCode } from "./publicEnv";
import { resolveBrand } from "./registry";
import type { BrandConfig } from "./types";

/**
 * Brand feature switches (`features` in `brands/<brand>.ts`) and the routes
 * each one owns. A section that is off:
 * - answers "not found": the proxy (`src/proxy.ts`) sends its addresses to the 404
 *   page, and each of its pages starts with `requireBrandFeature()` (`./featureGate`), and
 * - is never linked (`brandLinkEnabled()` filters navigation, menus, tiles).
 *
 * Features follow the deployment's brand (`NEXT_PUBLIC_STOREFRONT_BRAND_CODE`),
 * the same brand whose UI the build carries, so the server and the browser
 * always agree (a local `*.localhost` data alias does not switch them).
 */
export type BrandFeature = keyof BrandConfig["features"];
export type BrandFeatures = BrandConfig["features"];

/** Route prefixes per feature (locale prefix stripped; a prefix covers its sub-paths). */
export const FEATURE_ROUTES: Readonly<Record<BrandFeature, readonly string[]>> = {
  storeLocator: ["/store-locator"],
  blog: ["/blog"],
  loyalty: ["/account/rewards", "/account/membership"],
  subscriptions: ["/subscriptions", "/account/subscription"],
  giftBox: ["/gift-box"],
  employeeBenefits: ["/account/employee-benefits"],
  reviews: ["/reviews"],
  accountPayments: ["/account/payments"],
};

/**
 * Where a switched-off section sends its old addresses instead of "not found" (an account page a
 * shopper may have bookmarked). A section not listed answers not found.
 */
export const FEATURE_OFF_REDIRECTS: Readonly<Partial<Record<BrandFeature, string>>> = {
  accountPayments: "/account",
};

/**
 * The address to send a switched-off section's path to (`/ar/account/payments` → `/ar/account`),
 * keeping its language prefix; null when the section is on or has no such address.
 */
export function switchedOffRedirect(href: string, features: BrandFeatures = brandFeatures()): string | null {
  const feature = featureForPath(href);
  if (!feature || brandFeatureEnabled(feature, features)) return null;
  const target = FEATURE_OFF_REDIRECTS[feature];
  if (!target) return null;
  const path = href.split(/[?#]/)[0] || "/";
  const bare = stripLocalePrefix(path);
  const languagePrefix = bare === "/" ? path.replace(/\/+$/, "") : path.slice(0, path.length - bare.length);
  return `${languagePrefix}${target}`;
}

/** The deployment's brand config (build-time brand code, else the default brand). */
function deploymentBrand(): BrandConfig {
  return resolveBrand({
    brandCode: buildBrandCode(),
  });
}

/** This deployment's feature switches. */
export function brandFeatures(): BrandFeatures {
  return deploymentBrand().features;
}

export function brandFeatureEnabled(
  feature: BrandFeature,
  features: BrandFeatures = brandFeatures(),
): boolean {
  return features[feature] === true;
}

function pathOnly(href: string): string {
  const path = href.split(/[?#]/)[0] || "/";
  return stripLocalePrefix(path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "") || "/";
}

/** The feature that owns a site path (`/ar/blog/x` → "blog"), or null. */
export function featureForPath(href: string): BrandFeature | null {
  if (!href || /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) return null;
  const path = pathOnly(href);
  for (const [feature, prefixes] of Object.entries(FEATURE_ROUTES) as Array<[BrandFeature, readonly string[]]>) {
    if (prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return feature;
  }
  return null;
}

/**
 * False when a link points into a section this brand has switched off.
 * External links and paths no feature owns are always allowed.
 */
export function brandLinkEnabled(href: string, features: BrandFeatures = brandFeatures()): boolean {
  const feature = featureForPath(href);
  return feature ? brandFeatureEnabled(feature, features) : true;
}
