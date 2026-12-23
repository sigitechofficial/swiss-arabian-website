import type { z } from "zod";
import type { brandConfigSchema } from "./brandConfig.schema";

/**
 * Design systems the site can render. A new brand either reuses one of these
 * or adds its own key here (and its tokens under src/theme).
 */
export const THEME_KEYS = ["swiss-arabian", "sapil"] as const;
export type ThemeKey = (typeof THEME_KEYS)[number];

/**
 * The one setting fixed when a brand's image is built: which brand it is (its
 * design and config are compiled in). Everything that differs per environment
 * is read when the server runs (src/lib/config/runtime.ts), so one image is
 * promoted unchanged from staging to production (deployment plan W4).
 */
export const BRAND_ENV_KEYS = ["NEXT_PUBLIC_STOREFRONT_BRAND_CODE"] as const;
export type BrandEnvKey = (typeof BRAND_ENV_KEYS)[number];

const MOVED_TO_SWITCHBOARD =
  "analytics, Insider's website tag, Tabby / Tamara promos, Google Maps and sign-in are set per market in the admin (Settings → Integrations)";
const MOVED_TO_RUNTIME =
  "environment settings are read when the server runs (APP_ENV, API_BASE_URL, SEO_INDEXING_ENABLED; local only: STOREFRONT_HOST, LOCAL_STOREFRONTS), so one image serves every environment";
const SAME_ORIGIN =
  "the browser calls its own address (/storefront, /catalog, catalog images), which the website forwards to the backend";
const FROM_BACKEND =
  "customer email verification follows the backend (CUSTOMER_VERIFICATION_ENABLED), which the website reads from /storefront/site/integrations, so the two can never disagree";
const RETURN_FROM_SITE =
  "payment returns go to the market website the shopper is on (checked by the backend)";
const MARKET_LANGUAGES =
  "each market's languages and default language come from the admin (Markets → languages) through /storefront/site";
const FROM_ADMIN_PER_MARKET =
  "the shopping assistant, on-site messages and first-party tracking are switched per brand + market in the admin (Settings → Shopping assistant, Settings → Integrations) and read from the backend";

/**
 * Settings this website no longer reads, and why. The build check refuses them
 * so a deployment never believes it still sets them.
 */
export const REMOVED_ENV_SETTINGS = {
  NEXT_PUBLIC_GTM_ID: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_GA4_ID: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_INSIDER_ENABLED: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_INSIDER_ACCOUNT_ID: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_INSIDER_SCRIPT_HOST: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_TABBY_PUBLIC_KEY: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_TABBY_MERCHANT_CODE: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_ENABLE_TABBY: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_ENABLE_TAMARA: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_TAMARA_PUBLIC_KEY: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_ENABLE_PAYMOB: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_ENABLE_OAUTH: MOVED_TO_SWITCHBOARD,
  NEXT_PUBLIC_APP_ENV: MOVED_TO_RUNTIME,
  NEXT_PUBLIC_STOREFRONT_HOST: MOVED_TO_RUNTIME,
  NEXT_PUBLIC_SEO_INDEXING_ENABLED: MOVED_TO_RUNTIME,
  NEXT_PUBLIC_LOCAL_STOREFRONTS: MOVED_TO_RUNTIME,
  NEXT_PUBLIC_USE_LOCAL_API: SAME_ORIGIN,
  NEXT_PUBLIC_LOCAL_API_BASE_URL: SAME_ORIGIN,
  NEXT_PUBLIC_DEV_API_BASE_URL: SAME_ORIGIN,
  NEXT_PUBLIC_STAGING_API_BASE_URL: SAME_ORIGIN,
  NEXT_PUBLIC_PRODUCTION_API_BASE_URL: SAME_ORIGIN,
  NEXT_PUBLIC_CATALOG_MEDIA_BASE_URL: SAME_ORIGIN,
  NEXT_PUBLIC_LOCAL_RETURN_URL: RETURN_FROM_SITE,
  NEXT_PUBLIC_DEV_RETURN_URL: RETURN_FROM_SITE,
  NEXT_PUBLIC_STAGING_RETURN_URL: RETURN_FROM_SITE,
  NEXT_PUBLIC_PRODUCTION_RETURN_URL: RETURN_FROM_SITE,
  NEXT_PUBLIC_CUSTOMER_VERIFICATION_UI: FROM_BACKEND,
  NEXT_PUBLIC_SHOP_LOCALES: MARKET_LANGUAGES,
  NEXT_PUBLIC_DEFAULT_LOCALE: MARKET_LANGUAGES,
  NEXT_PUBLIC_ASSISTANT_ENABLED: FROM_ADMIN_PER_MARKET,
  NEXT_PUBLIC_ONSITE_ENABLED: FROM_ADMIN_PER_MARKET,
  NEXT_PUBLIC_TRACKING_ENABLED: FROM_ADMIN_PER_MARKET,
} as const;
export const REMOVED_ENV_KEYS = Object.keys(REMOVED_ENV_SETTINGS) as Array<
  keyof typeof REMOVED_ENV_SETTINGS
>;
export type RemovedEnvKey = keyof typeof REMOVED_ENV_SETTINGS;

/** Raw values of the per-brand settings (undefined = not set). */
export type BrandPublicEnv = Partial<Record<BrandEnvKey | RemovedEnvKey, string>>;

export type BrandConfig = z.infer<typeof brandConfigSchema>;
export type LocalizedText = BrandConfig["name"];

/** The active brand: static config + this deployment's integration ids. */
export type ActiveBrand = BrandConfig;
