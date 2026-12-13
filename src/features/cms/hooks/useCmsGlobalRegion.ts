"use client";

import { usePromotionPreview } from "@/features/promotions/utils/usePromotionPreview";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelectedCatalogMarket } from "@/features/markets/hooks/useSelectedCatalogMarket";
import { useMarket } from "@/providers/MarketProvider";
import {
  cmsGlobalKeys,
  fetchCmsGlobalRegion,
  firstSectionOfType,
  type CmsGlobalRegionSlug,
} from "../api/cmsGlobalRegion.service";
import type { CmsLink, CmsSection } from "../types/cmsHome.types";
import { formatMoney } from "@/lib/format/money";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketDelivery } from "@/features/markets/hooks/useMarketDelivery";
import { fillAnnouncementTokens, type AnnouncementTokenValues } from "../utils/announcementTokens";

/**
 * A site-wide CMS region (announcement bar, footer) for the selected market.
 * Content is published under the market's own language code, not the one in the address.
 */
export function useCmsGlobalRegion(slug: CmsGlobalRegionSlug) {
  const market = useSelectedCatalogMarket();
  const zoneCode = market?.zoneCode ?? "";
  const languageCode = useMarket().contentLanguage ?? "";
  // Discount preview from the admin: its top bar messages come with this key.
  const preview = usePromotionPreview();
  return useQuery({
    queryKey: preview
      ? [...cmsGlobalKeys.region(slug, zoneCode, languageCode), "promotion-preview", preview]
      : cmsGlobalKeys.region(slug, zoneCode, languageCode),
    queryFn: () => fetchCmsGlobalRegion({ slug, zoneCode, languageCode }),
    enabled: Boolean(zoneCode && languageCode),
    staleTime: 60_000,
  });
}

export type AnnouncementItem = { message: string; link: CmsLink | null };

export type AnnouncementBarContent = {
  items: AnnouncementItem[];
  /**
   * The language the messages are written in when it is not the page's: the market had no version
   * in the page's language and the backend served its default language's (owner 2026-12-13).
   * The line then says so (`lang`), so screen readers read it in that language.
   */
  otherLanguage?: string | null;
  rotationIntervalMs: number | null;
  backgroundColor: string | null;
  textColor: string | null;
};

function asLink(raw: unknown): CmsLink | null {
  if (!raw || typeof raw !== "object") return null;
  const link = raw as CmsLink;
  return link.type ? link : null;
}

/**
 * The market's announcement bar: only its messages (fixed texts could promise what it doesn't offer).
 * `{freeDeliveryThreshold}` in a message is the market's own amount (`announcementTokens.ts`); a
 * message naming a value the market lacks is left out.
 */
export function parseAnnouncementBar(sections: CmsSection[], tokens: AnnouncementTokenValues = {}): AnnouncementBarContent {
  const data = (firstSectionOfType(sections, "ANNOUNCEMENT_BAR")?.data ?? {}) as {
    enabled?: boolean;
    messages?: Array<{ message?: string; link?: unknown }>;
    backgroundColor?: string | null;
    textColor?: string | null;
    rotationIntervalMs?: number;
  };
  const items =
    data.enabled === false
      ? []
      : (data.messages ?? []).flatMap((m) => {
          const written = m?.message?.trim();
          const message = written ? fillAnnouncementTokens(written, tokens) : null;
          return message ? [{ message, link: asLink(m.link) }] : [];
        });
  return {
    items,
    rotationIntervalMs: typeof data.rotationIntervalMs === "number" ? data.rotationIntervalMs : null,
    backgroundColor: data.backgroundColor || null,
    textColor: data.textColor || null,
  };
}

export function useAnnouncementBar(): AnnouncementBarContent {
  const { data } = useCmsGlobalRegion("announcement-bar");
  const locale = useShopLocale();
  const { standardFreeOver, currency } = useMarketDelivery();
  const threshold = standardFreeOver
    ? formatMoney(standardFreeOver.threshold, currency, { locale, trimWholeAmounts: true })
    : null;
  const served = data?.page?.locale?.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  const pageLanguage = locale.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  const otherLanguage = served && served !== pageLanguage ? served : null;
  return useMemo(
    () => ({ ...parseAnnouncementBar(data?.sections ?? [], { freeDeliveryThreshold: threshold }), otherLanguage }),
    [data, threshold, otherLanguage],
  );
}

export type FooterContent = {
  newsletterHeading: string | null;
  newsletterPlaceholder: string | null;
  newsletterButtonLabel: string | null;
  copyrightText: string | null;
  showPaymentBadges: boolean;
};

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/**
 * The market's footer region (newsletter wording, copyright). Social links are the brand's
 * profiles from Brand identity (useBrandSocialLinks, UAE-G456), not a footer setting.
 */
export function parseFooterContent(sections: CmsSection[]): FooterContent {
  const data = (firstSectionOfType(sections, "FOOTER")?.data ?? {}) as Record<string, unknown>;
  return {
    newsletterHeading: text(data.newsletterHeading),
    newsletterPlaceholder: text(data.newsletterPlaceholder),
    newsletterButtonLabel: text(data.newsletterButtonLabel),
    copyrightText: text(data.copyrightText),
    showPaymentBadges: data.showPaymentBadges !== false,
  };
}

export function useFooterContent(): FooterContent {
  const { data } = useCmsGlobalRegion("footer");
  return useMemo(() => parseFooterContent(data?.sections ?? []), [data]);
}
