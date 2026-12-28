"use client";

import Script from "next/script";
import { useEffect } from "react";
import { configureGoogleEvents } from "@/lib/analytics/googleEvents";
import { useConsent } from "@/lib/consent/useConsent";
import type { SiteIntegrations } from "@/lib/site/siteIntegrations.types";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** The website a page belongs to: lets one tag setup per brand tell markets apart. */
export type AnalyticsSiteContext = {
  /** Website address, e.g. `ksa.swissarabian.com`. */
  siteHost: string | null;
  /** Market code, e.g. `KSA`. */
  market: string | null;
  /** ISO country, e.g. `SA`. */
  country: string | null;
  /** ISO currency, e.g. `SAR`. */
  currency: string | null;
  /** Page language, e.g. `ar`. */
  language: string | null;
};

/** Characters that could end the script tag or the line inside an inline script. */
const UNSAFE_IN_SCRIPT = new RegExp(`[<>&${String.fromCharCode(0x2028, 0x2029)}]`, "g");

/** JSON safe inside an inline script (no `</script>` break-out). */
function inlineJson(value: unknown): string {
  return JSON.stringify(value).replace(
    UNSAFE_IN_SCRIPT,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

/** dataLayer / GA4 fields for the site context (empty values left out). */
export function analyticsSiteFields(context: AnalyticsSiteContext | undefined) {
  if (!context) return {};
  const fields: Record<string, string> = {};
  if (context.siteHost) fields.site_host = context.siteHost;
  if (context.market) fields.market = context.market;
  if (context.country) fields.market_country = context.country;
  if (context.currency) fields.currency = context.currency;
  if (context.language) fields.site_language = context.language;
  return fields;
}

type ConsentState = "granted" | "denied";

/** Google consent mode v2 values from the cookie banner choice. */
function googleConsent(analytics: boolean, marketing: boolean): Record<string, ConsentState> {
  const ads: ConsentState = marketing ? "granted" : "denied";
  return {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  };
}

/**
 * Google Tag Manager (preferred: GA4 and other tags are managed there) or GA4 directly.
 * Loads only when GA4 / GTM is on for the address's market on the integrations
 * switchboard (ADR-005 phase E) **and** the shopper allowed analytics in the cookie
 * banner. A brand may share one container across its market websites or give a
 * market its own. The page first tells it which website, market, country, currency
 * and language it is (dataLayer, or GA4 page fields), so one shared container can
 * still send each market to its own GA4 property. Google consent mode is set before
 * the tag loads and updated when the choice changes, so advertising tags inside GTM
 * follow the marketing choice. GA4 records page changes in this single-page app
 * through its history tracking.
 */
export function AnalyticsScripts({
  ids,
  context,
}: {
  ids: SiteIntegrations["analytics"];
  context?: AnalyticsSiteContext;
}) {
  const gtmId = ids?.gtmContainerId ?? null;
  const ga4Id = ids?.ga4MeasurementId ?? null;
  const fields = analyticsSiteFields(context);
  const hasFields = Object.keys(fields).length > 0;
  const consent = useConsent();
  const analytics = consent?.analytics === true;
  const marketing = consent?.marketing === true;

  const known = consent !== null;

  // A later change reaches tags already loaded, in both directions: marketing switched on in Cookie
  // settings, and analytics or marketing withdrawn (UAE-G365). Withdrawing analytics also stops the
  // scripts below from rendering, but GTM/GA4 already on the page keep running until reload, so they
  // must be told "denied". Nothing is sent before the stored choice is read (`consent` null).
  useEffect(() => {
    if (!known || typeof window === "undefined" || !window.dataLayer) return;
    // gtag commands must be pushed as an `arguments` object, not an array.
    const layer = window.dataLayer;
    const gtag = function (..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments);
    };
    gtag("consent", "update", googleConsent(analytics, marketing));
  }, [known, analytics, marketing]);

  // Shopping events start here: this effect runs after the scripts below have added theirs, so the consent
  // default and the site fields are on the dataLayer before the first event.
  useEffect(() => {
    if (known) configureGoogleEvents({ gtm: gtmId !== null, ga4: ga4Id !== null }, analytics);
  }, [known, analytics, gtmId, ga4Id]);

  if (!analytics || (!gtmId && !ga4Id)) return null;

  const consentDefault = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',${JSON.stringify(googleConsent(true, marketing))});`;

  if (gtmId) {
    return (
      <>
        <Script id="gtm-consent" strategy="afterInteractive">
          {consentDefault}
        </Script>
        <Script id="gtm-init" strategy="afterInteractive">
          {`${hasFields ? `window.dataLayer=window.dataLayer||[];window.dataLayer.push(${inlineJson(fields)});` : ""}(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      </>
    );
  }
  return (
    <>
      <Script id="ga4-consent" strategy="afterInteractive">
        {consentDefault}
      </Script>
      <Script
        id="ga4-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}'${hasFields ? `,${inlineJson(fields)}` : ""});`}
      </Script>
    </>
  );
}
