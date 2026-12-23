"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { configureMetaPixel, metaPageView } from "@/lib/analytics/metaPixel";
import { useConsentFor } from "@/lib/consent/useConsent";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

/**
 * Starts the market's Meta Pixel once the shopper allows marketing cookies and reports each page.
 * Renders nothing; does nothing where "Meta Pixel" is off in the admin switchboard.
 */
export function MetaPixel() {
  const pathname = usePathname();
  const pixelId = useSiteIntegrations().metaPixel?.pixelId ?? null;
  const marketing = useConsentFor("marketing");
  const reported = useRef<string | null>(null);

  useEffect(() => {
    configureMetaPixel(pixelId);
  }, [pixelId, marketing]);

  useEffect(() => {
    if (!pixelId || !marketing || reported.current === pathname) return;
    if (metaPageView()) reported.current = pathname;
  }, [pathname, pixelId, marketing]);

  return null;
}
