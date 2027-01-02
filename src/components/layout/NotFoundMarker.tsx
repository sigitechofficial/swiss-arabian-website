"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { markPageNotFound } from "@/lib/analytics/siteEvents";
import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { reportMissingAddress } from "@/lib/seo/missingAddress";
import { useMarket } from "@/providers/MarketProvider";

/**
 * Tells the web performance tracking that this page is "not found" (Shopify's page type "404"),
 * so a missing collection or product is not reported as one, and tells the shop's staff which address
 * a visitor looked for (admin, Website → Redirects → Not found). Renders nothing.
 */
export function NotFoundMarker() {
  const pathname = usePathname();
  const { marketId } = useMarket();
  useEffect(() => {
    if (pathname) markPageNotFound(stripLocalePrefix(pathname));
  }, [pathname]);
  useEffect(() => {
    // Without a market the shop does not know yet what it sells here.
    if (pathname && marketId) reportMissingAddress(pathname, marketId);
  }, [pathname, marketId]);
  return null;
}
