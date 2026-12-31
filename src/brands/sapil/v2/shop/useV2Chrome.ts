"use client";

import { usePathname } from "next/navigation";
import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { chooseDesign } from "@/lib/site/pageDesigns.core";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

/**
 * Whether a v2 page draws the v2 header and footer (owner 2026-12-31: one header and footer on the whole site, the
 * landing page's). They follow the market's home page: Website → Page designs → Home → Design 2, or the team's
 * /preview/design-2 pages (local and dev only). Otherwise a v2 page (a policy, the bag, a collection…) keeps its v2
 * body inside the site's Design 1 header and footer, the ones the landing page shows.
 */
export function useV2Chrome(): boolean {
  const { pageDesigns } = useSiteIntegrations();
  const path = stripLocalePrefix(usePathname() || "/");
  return path.startsWith("/preview/design-2") || chooseDesign("home", pageDesigns ?? {}) === 2;
}
