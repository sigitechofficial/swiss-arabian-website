"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { markPageNotFound } from "@/lib/analytics/siteEvents";
import { stripLocalePrefix } from "@/lib/i18n/localePath";

/**
 * Tells the web performance tracking that this page is "not found" (Shopify's page type "404"),
 * so a missing collection or product is not reported as one. Renders nothing.
 */
export function NotFoundMarker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) markPageNotFound(stripLocalePrefix(pathname));
  }, [pathname]);
  return null;
}
