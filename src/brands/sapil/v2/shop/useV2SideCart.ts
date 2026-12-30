"use client";

import { usePathname } from "next/navigation";
import { stripLocalePrefix } from "@/lib/i18n/localePath";
import { chooseDesign } from "@/lib/site/pageDesigns.core";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";

/** The v2 side cart's panel classes (v2Skin.css `.sv2k`, v2Shop.css `.sv2k-drawer`). */
export const V2_SIDE_CART_CLASS = "sv2k sv2k-drawer";

/**
 * Whether the bag panel takes the v2 look: Website → Page designs → Side cart → Design 2 for this market, or the
 * team's /preview/design-2 pages (local and dev only; those routes answer "not found" elsewhere).
 */
export function useV2SideCart(): boolean {
  const { pageDesigns } = useSiteIntegrations();
  const path = stripLocalePrefix(usePathname() || "/");
  return path.startsWith("/preview/design-2") || chooseDesign("side-cart", pageDesigns ?? {}) === 2;
}
