"use client";

import { useEffect } from "react";
import { onCLS, onFCP, onINP, onLCP, onTTFB } from "web-vitals/attribution";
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

/** What web-vitals' attribution build reports: the metric and the element behind it. */
type AttributedMetric = {
  id: string;
  name: string;
  value: number;
  rating?: string;
  navigationType?: string;
  attribution?: { target?: string; interactionTarget?: string; largestShiftTarget?: string };
};

/**
 * The element behind a vital, as web-vitals names it (a short CSS selector, never the element's
 * text): the largest paint's element (LCP), the element interacted with (INP), the element that
 * moved most (CLS). FCP and TTFB name none.
 */
export function webVitalTarget(metric: AttributedMetric): string | undefined {
  const a = metric.attribution;
  if (!a) return undefined;
  if (metric.name === "LCP") return a.target;
  if (metric.name === "INP") return a.interactionTarget;
  if (metric.name === "CLS") return a.largestShiftTarget;
  return undefined;
}

function report(metric: AttributedMetric): void {
  if (typeof window === "undefined") return;
  loadPath ??= stripLocalePrefix(window.location.pathname || "/");
  const path = metric.navigationType === "back-forward-cache" ? (restorePath ?? loadPath) : loadPath;
  const vital: WebVitalMetric = {
    id: metric.id,
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    navigationType: metric.navigationType,
    target: webVitalTarget(metric),
  };
  trackWebVital(vital, path);
}

// web-vitals observes the page once: registering again (a remount) would report every metric twice.
let observing = false;

/**
 * Web performance of each page load (the first load and back/forward-cache restores; in-site page
 * changes are not page loads): LCP, INP and CLS with the element behind them, and FCP and TTFB, for
 * the web performance reports (UAE-G1220, UAE-G1244). From web-vitals' attribution build, the only one
 * that names the element. Renders nothing; sent through the first-party tracker, so only with the
 * market's first-party tracking switch on and the shopper's analytics consent.
 */
export function WebVitalsTracker() {
  useEffect(() => {
    if (observing) return;
    observing = true;
    onLCP(report);
    onINP(report);
    onCLS(report);
    onFCP(report);
    onTTFB(report);
  }, []);
  return null;
}

/** Tests: observe again in the next render. */
export function resetWebVitalsTrackerForTests(): void {
  observing = false;
  loadPath = null;
  restorePath = null;
}
