import { unstable_cache } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/config/env";
import { backendGateHeaders } from "@/lib/site/edge";
import {
  ALL_SIGN_IN_WAYS,
  NO_PAYMENT_BADGE_GROUPS,
  SITE_INTEGRATIONS_OFF,
  siteIntegrationsTag,
  PDP_PROMISES_ALL_ON,
  DEFAULT_PAGE_FONTS,
  type SiteIntegrations,
} from "./siteIntegrations.types";

/**
 * Fallback refresh: the backend tells the website to refresh an address's
 * settings right after a change (POST /api/site-config/revalidate); if that call
 * is lost, pages still pick the change up within this time.
 */
export const SITE_INTEGRATIONS_REVALIDATE_SECONDS = 300;
const FETCH_TIMEOUT_MS = 3_000;

const id = (pattern: RegExp) => z.string().trim().regex(pattern);
const optionalText = z.string().trim().min(1).max(200).nullable();
/** The order amounts a payment method accepts. Missing or malformed: no limit, the method itself stays. */
const amountLimit = z.string().trim().regex(/^\d+(\.\d+)?$/).nullable().catch(null);

/** The backend answer, checked: a malformed value is dropped, never rendered into a tag. */
const responseSchema = z.object({
  marketCode: z.string().nullable(),
  analytics: z
    .object({
      gtmContainerId: id(/^GTM-[A-Z0-9]{4,12}$/).nullable(),
      ga4MeasurementId: id(/^G-[A-Z0-9]{4,16}$/).nullable(),
    })
    .nullable(),
  insiderTag: z
    .object({
      accountId: id(/^\d{4,12}$/),
      scriptHost: id(/^[a-z0-9.-]+\.[a-z]{2,}$/),
    })
    .nullable(),
  metaPixel: z.object({ pixelId: id(/^\d{10,20}$/) }).nullable(),
  tiktokPixel: z.object({ pixelId: id(/^[A-Z0-9]{15,30}$/) }).nullable(),
  snapchatPixel: z.object({ pixelId: id(/^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/) }).nullable(),
  paymentPromos: z.object({
    tabby: z
      .object({
        merchantCode: optionalText,
        publicKey: id(/^pk_[A-Za-z0-9_-]+$/).nullable(),
        minAmount: amountLimit,
        maxAmount: amountLimit,
      })
      .nullable(),
    tamara: z
      .object({
        merchantCode: optionalText,
        // Optional in the answer: without it the website shows plain wording, not Tamara's widget.
        publicKey: optionalText.optional().transform((value) => value ?? null),
        minAmount: amountLimit,
        maxAmount: amountLimit,
      })
      .nullable(),
  }),
  paymentBadges: z.array(id(/^[A-Z0-9_]{2,30}$/)).max(30),
  // UAE-G1230: each badge's name (alt text) from the backend's catalogues; missing from an older
  // backend (the badge then shows its code's tidy label).
  paymentBadgeNames: z.record(z.string().regex(/^[A-Z0-9_]{2,30}$/), z.string().trim().min(1).max(60)),
  // UAE-G1230: the same badges by kind, for pages that name each kind in words (missing from an
  // older backend: those pages then show nothing rather than a guessed list).
  paymentBadgeGroups: z.object({
    cards: z.array(id(/^[A-Z0-9_]{2,30}$/)).max(30),
    wallets: z.array(id(/^[A-Z0-9_]{2,30}$/)).max(30),
    payLater: z.array(id(/^[A-Z0-9_]{2,30}$/)).max(30),
    cashOnDelivery: z.boolean(),
  }),
  googleMaps: z
    .object({
      browserKey: id(/^[A-Za-z0-9_-]{20,120}$/),
      mapId: id(/^[A-Za-z0-9_-]{1,64}$/).nullable(),
    })
    .nullable(),
  signIn: z.object({
    google: z.object({ clientId: id(/^[A-Za-z0-9._-]{8,200}$/) }).nullable(),
    apple: z.object({ clientId: id(/^[A-Za-z0-9._-]{3,200}$/) }).nullable(),
  }),
  accountVerification: z.boolean(),
  signInWays: z.object({
    emailPassword: z.boolean(),
    emailCode: z.boolean(),
    phonePassword: z.boolean(),
    phoneCode: z.boolean(),
  }),
  onsiteMessages: z.boolean(),
  firstPartyTracking: z.boolean(),
  consentRequired: z.boolean(),
  cookieBanner: z.record(
    z.string().regex(/^[a-z]{2}(-[A-Za-z]{2,4})?$/),
    z.object({ title: z.string().trim().min(1).max(400).optional(), body: z.string().trim().min(1).max(2000).optional() }),
  ),
  pdpPromises: z.object({
    dispatchCountdown: z.boolean(),
    deliveryDays: z.boolean(),
    freeDelivery: z.boolean(),
    returns: z.boolean(),
  }),
  pageDesigns: z
    .record(z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/), z.number().int().min(1).max(99))
    .refine((value) => Object.keys(value).length <= 100),
  // Website → Page designs → Fonts (2027-01-01); missing from an older backend.
  pageFonts: z.object({ heading: z.enum(["BRAND", "READING"]), body: z.enum(["BRAND", "READING"]) }),
  // UAE-G1446: missing from an older backend (the codes' own words are then shown).
  fragranceFamilies: z.record(
    z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/),
    z.record(z.string().regex(/^[a-z]{2,3}$/), z.string().trim().min(1).max(200)),
  ),
  whatsappMarketing: z
    .object({
      wordingVersion: z.string().min(1).max(40),
      // A sentence that cannot name the number is no question we may ask.
      texts: z.record(z.string().regex(/^[a-z]{2,3}$/), z.string().trim().max(1000).includes("{phone}")),
    })
    .nullable(),
});

/**
 * Parses the backend answer. An integration whose values do not have the
 * expected shape is left off (each one on its own: a bad Maps key does not turn
 * analytics off).
 */
export function parseSiteIntegrations(raw: unknown): SiteIntegrations {
  const data = (raw && typeof raw === "object" && "data" in raw ? (raw as { data: unknown }).data : raw) as
    | Record<string, unknown>
    | null;
  if (!data || typeof data !== "object") return SITE_INTEGRATIONS_OFF;
  const shape = responseSchema.shape;
  const pick = <T,>(schema: z.ZodType<T>, value: unknown, fallback: T): T => {
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : fallback;
  };
  const promos = (data.paymentPromos ?? {}) as Record<string, unknown>;
  const promoShape = shape.paymentPromos.shape;
  const signIn = (data.signIn ?? {}) as Record<string, unknown>;
  const signInShape = shape.signIn.shape;
  return {
    marketCode: pick(shape.marketCode, data.marketCode, null),
    analytics: pick(shape.analytics, data.analytics, null),
    insiderTag: pick(shape.insiderTag, data.insiderTag, null),
    metaPixel: pick(shape.metaPixel, data.metaPixel, null),
    tiktokPixel: pick(shape.tiktokPixel, data.tiktokPixel, null),
    snapchatPixel: pick(shape.snapchatPixel, data.snapchatPixel, null),
    paymentPromos: {
      tabby: pick(promoShape.tabby, promos.tabby, null),
      tamara: pick(promoShape.tamara, promos.tamara, null),
    },
    paymentBadges: pick(shape.paymentBadges, data.paymentBadges, []),
    paymentBadgeNames: pick(shape.paymentBadgeNames, data.paymentBadgeNames, {}),
    paymentBadgeGroups: pick(shape.paymentBadgeGroups, data.paymentBadgeGroups, NO_PAYMENT_BADGE_GROUPS),
    googleMaps: pick(shape.googleMaps, data.googleMaps, null),
    signIn: {
      google: pick(signInShape.google, signIn.google, null),
      apple: pick(signInShape.apple, signIn.apple, null),
    },
    accountVerification: pick(shape.accountVerification, data.accountVerification, false),
    // Missing (older backend): every way, as before.
    signInWays: pick(shape.signInWays, data.signInWays, ALL_SIGN_IN_WAYS),
    // Fail-closed: missing or not a boolean (older backend) = off.
    onsiteMessages: pick(shape.onsiteMessages, data.onsiteMessages, false),
    firstPartyTracking: pick(shape.firstPartyTracking, data.firstPartyTracking, false),
    // Fail-safe the other way: missing (older backend) = consent required, as before.
    consentRequired: pick(shape.consentRequired, data.consentRequired, true),
    // Missing or malformed (older backend): the usual words.
    cookieBanner: pick(shape.cookieBanner, data.cookieBanner, {}),
    pdpPromises: pick(shape.pdpPromises, data.pdpPromises, PDP_PROMISES_ALL_ON),
    // Missing or malformed (older backend): every page shows Design 1.
    pageDesigns: pick(shape.pageDesigns, data.pageDesigns, {}),
    // Missing or malformed (older backend): the reading font for both, as before the setting.
    pageFonts: pick(shape.pageFonts, data.pageFonts, DEFAULT_PAGE_FONTS),
    fragranceFamilies: pick(shape.fragranceFamilies, data.fragranceFamilies, {}),
    // Fail-closed: missing (older backend) or malformed = not asked.
    whatsappMarketing: pick(shape.whatsappMarketing, data.whatsappMarketing, null),
  };
}

async function fetchSiteIntegrations(
  storefrontHost: string,
  marketCode: string | null,
): Promise<SiteIntegrations> {
  const query = marketCode ? `?market=${encodeURIComponent(marketCode)}` : "";
  const res = await fetch(`${env.apiBaseUrl}/storefront/site/integrations${query}`, {
    headers: { "x-storefront-host": storefrontHost, ...backendGateHeaders() },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
  // An unknown address has no integrations (and that answer may be cached).
  if (res.status === 404) return SITE_INTEGRATIONS_OFF;
  // Thrown, so an outage is never cached as "everything off".
  if (!res.ok) throw new Error(`site integrations ${res.status}`);
  return parseSiteIntegrations(await res.json());
}

/**
 * The integration settings of a website address (the registered storefront
 * host the backend knows), for the market the page is drawn for on an address
 * that serves several markets (`marketCode`; ignored by the backend on a
 * market's own address). Cached per address and market under the address's tag,
 * so the backend's refresh call updates every market's pages of that address.
 * Backend unreachable: everything off for this render (never a stale or default
 * tag); the next render asks again.
 */
export async function loadSiteIntegrations(
  storefrontHost: string | null,
  marketCode: string | null = null,
): Promise<SiteIntegrations> {
  return readSiteIntegrations(storefrontHost, marketCode).catch(() => SITE_INTEGRATIONS_OFF);
}

/** The same settings, but a failed read is thrown: for a choice a stored page must not get wrong (its design). */
export async function readSiteIntegrations(
  storefrontHost: string | null,
  marketCode: string | null = null,
): Promise<SiteIntegrations> {
  const host = storefrontHost?.trim().toLowerCase();
  if (!host || !env.apiBaseUrl) return SITE_INTEGRATIONS_OFF;
  const market = marketCode?.trim() || null;
  return unstable_cache(
    () => fetchSiteIntegrations(host, market),
    // "v11": the answer gained pageFonts ("v10": pdpPromises ("v9": whatsappMarketing ("v8": cookieBanner ("v7": fragranceFamilies ("v6": tiktokPixel and snapchatPixel ("v5": metaPixel ("v4": pageDesigns
    // ("v3": paymentBadgeNames, UAE-G1230; "v2": paymentBadges)))))); a kept answer without it is never read as the new shape.
    ["site-integrations", "v11", host, market ?? ""],
    {
      revalidate: SITE_INTEGRATIONS_REVALIDATE_SECONDS,
      tags: [siteIntegrationsTag(host)],
    },
  )();
}
