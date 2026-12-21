import { z } from "zod";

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

/** Brand code: SWISS_ARABIAN, SAPIL, or any future upper-snake code. */
const brandCode = z
  .string()
  .regex(/^[A-Z][A-Z0-9_]*$/, "brand code must be UPPER_SNAKE_CASE");

/** Text per locale (`en`, `ar`, later `fr` …). `en` is always present. */
const localizedText = z
  .record(z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "locale like en / ar / en-GB"), z.string().min(1))
  .refine((value) => typeof value.en === "string", {
    message: "needs an `en` entry",
  });

/** Hostname only (lowercase, no scheme / port / path). */
const hostname = z
  .string()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/,
    "hostname only: lowercase, no scheme, port or path",
  );

/** Site-relative path (`/assets/x.png`, `/pages/privacy-policy`). */
const sitePath = z.string().regex(/^\/[^\s]*$/, "must start with /");
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, "must be a #rrggbb colour");


export const brandConfigSchema = z.object({
  code: brandCode,
  /** Picks the design system (src/theme) — wired up later. */
  themeKey: z.enum(THEME_KEYS),
  defaultLocale: z.string().min(2),
  /** Brand name per locale ("Swiss Arabian" / "سويس أرابيان"). */
  name: localizedText,
  /** Default site name for titles; a market's backend SEO name wins. */
  siteName: localizedText,
  hosts: z.object({
    /** Live shop domains (one per market). */
    production: z.array(hostname),
    /** Staging / dev / preview deployments of this brand. */
    staging: z.array(hostname),
    /** Hosts used only on developer machines (e.g. `sapil.test`). */
    local: z.array(hostname),
  }),
  logo: z.object({
    src: sitePath,
    /** Footer / light-on-dark variant, when the brand has one. */
    footerSrc: sitePath.optional(),
    alt: localizedText,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  /**
   * The phone browser's bar and the installed app's colours (UAE-G879): `theme` matches the site
   * header, `background` the page (the app's splash screen). Used by the viewport and the manifest.
   */
  appColors: z.object({ theme: hexColor, background: hexColor }),
  icons: z.object({
    favicon: sitePath,
    appleTouchIcon: sitePath,
    appIcons: z.array(
      z.object({ src: sitePath, sizes: z.string().min(1), type: z.string().min(1) }),
    ),
  }),
  /** Fallback SEO text when the backend has none. */
  seo: z.object({
    defaultDescription: localizedText,
  }),
  /**
   * UAE-G1265: the brand's own story on the built-in homepage (shown only when the content service
   * cannot be reached): brand voice, not shared shop wording, so it lives with the brand. A brand
   * without one shows no story there.
   */
  houseStory: z
    .object({ eyebrow: localizedText, heading: localizedText, body: localizedText, imageAlt: localizedText })
    .optional(),
  /**
   * Brand-level switches (whole sections of the site). A section that is off
   * answers "not found" and is never linked: `src/lib/brand/features.ts` maps
   * each switch to its routes.
   */
  features: z.object({
    /** `/store-locator` */
    storeLocator: z.boolean(),
    /** `/blog`, `/blog/[slug]` */
    blog: z.boolean(),
    /** `/account/rewards`, `/account/membership` */
    loyalty: z.boolean(),
    /**
     * `/subscriptions/**`, `/account/subscription/**`: whether this brand's build
     * carries a subscription storefront at all (a code-level kill switch, not the
     * business switch). Whether a market sells subscriptions is the admin's
     * per-brand/market setting, read at runtime from
     * `GET /storefront/subscription-settings` (`enabled`, see
     * `features/subscriptions/hooks/useSubscriptionContext.ts`). Keep it false
     * for a brand that has no subscription screens of its own, so an admin
     * switch can never show another brand's subscription UI there.
     */
    subscriptions: z.boolean(),
    /** `/gift-box` */
    giftBox: z.boolean(),
    /** `/account/employee-benefits` (staff benefits from D365) */
    employeeBenefits: z.boolean(),
  }),
  /**
   * The brand's own catalogue landmarks the shared pages link to. Each brand names its collection
   * (Swiss Arabian "new-launches", Sapil "new-arrivals"); never one brand's slug in shared code.
   */
  catalog: z.object({
    /** The "New in" collection: the search's idle "New in" row and its "See all" link. */
    newInCollection: z.string().regex(/^[a-z0-9-]+$/, "a collection slug"),
  }),
  /** Settings that must be set when NEXT_PUBLIC_APP_ENV=production. */
});

export type BrandConfig = z.infer<typeof brandConfigSchema>;
export type LocalizedText = BrandConfig["name"];

/** The active brand: static config + this deployment's integration ids. */
export type ActiveBrand = BrandConfig;
