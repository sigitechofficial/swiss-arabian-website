import { z } from "zod";
import { THEME_KEYS, type BrandConfig } from "./types";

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
    /** `/reviews`: every product's reviews on one page */
    reviews: z.boolean(),
    /**
     * `/account/payments` (saved cards). Off: no tab, tile or link, and the address sends the
     * shopper to the account dashboard (FEATURE_OFF_REDIRECTS) instead of a "not found" page.
     */
    accountPayments: z.boolean(),
  }),
  /**
   * The brand's own catalogue landmarks the shared pages link to. Each brand names its collection
   * (Swiss Arabian "new-launches", Sapil "new-arrivals"); never one brand's slug in shared code.
   */
  catalog: z.object({
    /** The "New in" collection: the search's idle "New in" row and its "See all" link. */
    newInCollection: z.string().regex(/^[a-z0-9-]+$/, "a collection slug"),
  }),
  /**
   * How the brand writes prices in the platform's shared widgets (chat, offers, toasts), which use
   * `@/lib/format/money` without their own options. `trimWholeAmounts`: "⃃63", not "⃃63.00"
   * (Sapil, owner 2026-12-24: the chat's prices like the rest of Sapil); a fraction keeps its decimals.
   */
  money: z.object({
    trimWholeAmounts: z.boolean(),
  }),
  /** Settings that must be set when NEXT_PUBLIC_APP_ENV=production. */
});

/**
 * What is wrong with a brand config, one line each (none: it is fine). Run by the tests and by
 * `npm run check:brand` before a build, never on a page: the checker (zod) would be sent to every
 * shopper.
 */
export function brandConfigIssues(config: BrandConfig): string[] {
  const parsed = brandConfigSchema.safeParse(config);
  return parsed.success
    ? []
    : parsed.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`);
}
