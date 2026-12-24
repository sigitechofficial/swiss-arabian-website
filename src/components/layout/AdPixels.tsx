"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { adPageView } from "@/lib/analytics/adEvents";
import { keepAdClicks, noteAdClicks } from "@/lib/analytics/adMeasurement";
import { configureMetaPixel } from "@/lib/analytics/metaPixel";
import { configureSnapPixel } from "@/lib/analytics/snapPixel";
import { configureTiktokPixel } from "@/lib/analytics/tiktokPixel";
import { useConsentFor } from "@/lib/consent/useConsent";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

/**
 * Starts the market's ad pixels (Meta, TikTok, Snap) once the shopper allows marketing cookies,
 * reports each page and keeps the ad click the shopper arrived with. Renders nothing; does nothing for a pixel that is off in the admin switchboard.
 */
export function AdPixels() {
  const pathname = usePathname();
  const { metaPixel, tiktokPixel, snapchatPixel } = useSiteIntegrations();
  const meta = metaPixel?.pixelId ?? null;
  const tiktok = tiktokPixel?.pixelId ?? null;
  const snap = snapchatPixel?.pixelId ?? null;
  const marketing = useConsentFor("marketing");
  const reported = useRef<string | null>(null);

  useEffect(() => {
    configureMetaPixel(meta);
    configureTiktokPixel(tiktok);
    configureSnapPixel(snap);
  }, [meta, tiktok, snap, marketing]);

  // The ad click in the landing address, stored only once the shopper allows marketing cookies.
  useEffect(() => {
    noteAdClicks(window.location.search);
    keepAdClicks({ ttclid: Boolean(tiktok), sccid: Boolean(snap) });
  }, [pathname, tiktok, snap, marketing]);

  useEffect(() => {
    if (!(meta || tiktok || snap) || !marketing || reported.current === pathname) return;
    if (adPageView()) reported.current = pathname;
  }, [pathname, meta, tiktok, snap, marketing]);

  return null;
}
