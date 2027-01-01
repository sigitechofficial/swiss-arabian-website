/**
 * What a website address may load: analytics, Insider's website tag, pay-later
 * promos and Google Maps — from the backend's switchboard for the market the
 * address shows (`GET /storefront/site/integrations`, ADR-005 phase E). Nothing
 * here is a build setting: switching an integration off in the admin removes it
 * from the website.
 */
/** The product page's promise lines, each shown unless switched off. */
export type PdpPromises = { dispatchCountdown: boolean; deliveryDays: boolean; freeDelivery: boolean; returns: boolean };

/** Every line shown: the default, and what an older backend without the setting means. */
export const PDP_PROMISES_ALL_ON: PdpPromises = { dispatchCountdown: true, deliveryDays: true, freeDelivery: true, returns: true };

/** BRAND: the brand's own font; READING: the reading font (Outfit). */
export type PageFont = "BRAND" | "READING";
export type PageFonts = { heading: PageFont; body: PageFont };
/** No choice in the admin, or an older backend: the reading font for both (owner 2027-01-01). */
export const DEFAULT_PAGE_FONTS: PageFonts = { heading: "READING", body: "READING" };

export type SiteIntegrations = {
  /** The market these settings follow; null when the backend could not say (all off). */
  marketCode: string | null;
  /** Tag Manager (preferred) or GA4. */
  analytics: { gtmContainerId: string | null; ga4MeasurementId: string | null } | null;
  insiderTag: { accountId: string; scriptHost: string } | null;
  /** Meta Pixel on for the market (admin switchboard). Loads only after marketing consent. */
  metaPixel: { pixelId: string } | null;
  /** TikTok Pixel on for the market. Loads only after marketing consent. */
  tiktokPixel: { pixelId: string } | null;
  /** Snap Pixel on for the market. Loads only after marketing consent. */
  snapchatPixel: { pixelId: string } | null;
  /** Only providers the market's checkout offers now; the ids are optional. */
  paymentPromos: {
    /**
     * minAmount / maxAmount (QA-77): the order amounts the market's method accepts; null or absent
     * = no limit (older backends send none).
     */
    tabby: {
      merchantCode: string | null;
      publicKey: string | null;
      minAmount?: string | null;
      maxAmount?: string | null;
    } | null;
    /** `publicKey`: Tamara widget v2 key (browser-safe); null → plain pay-in-4 wording instead of the widget. */
    tamara: {
      merchantCode: string | null;
      publicKey: string | null;
      minAmount?: string | null;
      maxAmount?: string | null;
    } | null;
  };
  /** What the market's checkout accepts (VISA, APPLE_PAY, TABBY, CASH…); empty when not known. */
  paymentBadges: string[];
  /** UAE-G1230: each badge's name (alt text) from the backend's catalogues; cash has none. */
  paymentBadgeNames: Record<string, string>;
  /** UAE-G1230: the same badges by kind; all empty when not known. */
  paymentBadgeGroups: PaymentBadgeGroups;
  googleMaps: { browserKey: string; mapId: string | null } | null;
  /** Social sign-in on for the market: the website's client id per provider (ADR-005 phase G). */
  signIn: {
    google: { clientId: string } | null;
    apple: { clientId: string } | null;
  };
  /**
   * Customer email verification is on in the backend: sign-up asks for the
   * emailed code, code sign-in is offered, an unverified email sign-in goes to
   * the code screen. The backend is the only source (no build setting).
   */
  accountVerification: boolean;
  /** The ways customers sign in and sign up here (admin Settings → Customer accounts). The server enforces them. */
  signInWays: SignInWays;
  /**
   * The website's own pop-ups and banners are on for this market (admin switchboard
   * "On-site messages"; was NEXT_PUBLIC_ONSITE_ENABLED). Shown only after marketing consent.
   */
  onsiteMessages: boolean;
  /**
   * First-party page-view / engagement events are on for this market (admin switchboard
   * "First-party tracking"; was NEXT_PUBLIC_TRACKING_ENABLED). Sent only after analytics consent.
   */
  firstPartyTracking: boolean;
  /**
   * The market asks for the shopper's consent before analytics and marketing run (admin, per market).
   * As Shopify: where it is not required there is no cookie banner and analytics/marketing run from
   * the first page (the footer "Cookie settings" still lets a shopper refuse); where it is required,
   * nothing optional runs before a choice. Fail-safe: unknown = required.
   */
  consentRequired: boolean;
  /**
   * The brand's own words for the cookie banner per language (admin Settings → Customer privacy);
   * a text it did not write is the website's usual one. Words only: the choices stay as they are.
   */
  cookieBanner: Record<string, { title?: string; body?: string }>;
  /**
   * Which promise lines the product page shows (admin Settings → Product page; owner 2027-01-01). Off hides
   * the line only; its value (cut-off, delivery days, free delivery, return window) stays in use elsewhere.
   */
  pdpPromises: PdpPromises;
  /**
   * Pages that show a design other than Design 1 (admin Website → Page designs), for this address's
   * market. A page not listed, or listed with a design this build does not carry, shows Design 1.
   */
  pageDesigns: Record<string, number>;
  /**
   * Fonts of the information pages (FAQ, policies, Our story, Contact), admin Website → Page designs:
   * BRAND (the brand's own font) or READING (the reading font, Outfit), for headings and body text.
   */
  pageFonts: PageFonts;
  /**
   * The brand's scent families by the code products and the filter carry, with their name per language
   * (UAE-G1446; admin → Products → Scent families). Empty: the code's own words are shown.
   */
  fragranceFamilies: Record<string, Record<string, string>>;
  /**
   * The sign-up asks for WhatsApp marketing (ST-53; admin Settings → Checkout): the whole sentence per
   * language, with `{phone}` where the shopper's number goes. Null: the market does not ask.
   */
  whatsappMarketing: WhatsAppMarketingQuestion | null;
};

export type WhatsAppMarketingQuestion = { wordingVersion: string; texts: Record<string, string> };

/** Everything off: no answer from the backend never means "use some default". */
/** A market's payment badges by kind (the same codes as `paymentBadges`). */
export type PaymentBadgeGroups = {
  cards: string[];
  wallets: string[];
  payLater: string[];
  cashOnDelivery: boolean;
};

export type SignInWays = { emailPassword: boolean; emailCode: boolean; phonePassword: boolean; phoneCode: boolean };

/** Nothing said: every way is shown, and the server refuses the ones that are off. */
export const ALL_SIGN_IN_WAYS: SignInWays = { emailPassword: true, emailCode: true, phonePassword: true, phoneCode: true };

export const NO_PAYMENT_BADGE_GROUPS: PaymentBadgeGroups = {
  cards: [],
  wallets: [],
  payLater: [],
  cashOnDelivery: false,
};

export const SITE_INTEGRATIONS_OFF: SiteIntegrations = {
  marketCode: null,
  analytics: null,
  insiderTag: null,
  metaPixel: null,
  tiktokPixel: null,
  snapchatPixel: null,
  paymentPromos: { tabby: null, tamara: null },
  paymentBadges: [],
  paymentBadgeNames: {},
  paymentBadgeGroups: NO_PAYMENT_BADGE_GROUPS,
  googleMaps: null,
  signIn: { google: null, apple: null },
  accountVerification: false,
  signInWays: ALL_SIGN_IN_WAYS,
  onsiteMessages: false,
  firstPartyTracking: false,
  consentRequired: true,
  cookieBanner: {},
  pdpPromises: PDP_PROMISES_ALL_ON,
  pageDesigns: {},
  pageFonts: DEFAULT_PAGE_FONTS,
  fragranceFamilies: {},
  whatsappMarketing: null,
};

/**
 * Cache tag of an address's catalogue pages (home, listings, collections, categories, product
 * pages): every server-side read of the API while rendering them carries it, so the backend's
 * catalogue refresh (a price, stock or visibility change: UAE-G452) rebuilds them on the next
 * visit instead of after the 5-minute revalidate period. The port is dropped: the backend names
 * addresses without one.
 */
export function sitePagesTag(storefrontHost: string): string {
  return `site-pages:${storefrontHost.trim().toLowerCase().replace(/:\d+$/, "")}`;
}

/** Cache tag of an address's settings; the backend's refresh call names the address. */
export function siteIntegrationsTag(storefrontHost: string): string {
  return `site-integrations:${storefrontHost.toLowerCase()}`;
}
