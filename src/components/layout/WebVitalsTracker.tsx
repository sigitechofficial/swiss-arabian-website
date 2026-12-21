"use client";

import { useReportWebVitals } from "next/web-vitals";
import { trackWebVital, type WebVitalMetric } from "@/lib/analytics/siteEvents";
import { stripLocalePrefix } from "@/lib/i18n/localePath";

// The page this load started on: CLS and INP arrive when the page is hidden, maybe after the
// shopper moved on inside the site, and belong to the page that was loaded (as CrUX files them).
let loadPath: string | null = null;
// A back/forward-cache restore is a page load of its own: it shows the page the shopper left.
let restorePath: string | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restorePath = stripLocalePrefix(window.location.pathname || "/");
  });
}

// A stable function: Next calls a new one again with every metric so far.
function report(metric: WebVitalMetric): void {
  if (typeof window === "undefined") return;
  loadPath ??= stripLocalePrefix(window.location.pathname || "/");
  const path = metric.navigationType === "back-forward-cache" ? (restorePath ?? loadPath) : loadPath;
  trackWebVital(metric, path);
}

/**
 * Core Web Vitals (LCP, INP, CLS) of each page load (the first load and back/forward-cache
 * restores; in-site page changes are not page loads), for the web performance reports. Renders
 * nothing; sent through the first-party tracker, so only with the market's first-party tracking
 * switch on and the shopper's analytics consent.
 */
export function WebVitalsTracker() {
  useReportWebVitals(report);
  return null;
}
