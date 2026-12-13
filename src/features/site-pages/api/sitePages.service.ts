import { cache } from "react";
import { apiGet } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { fillContentHtml, fillContentText, type ContentTokenValues } from "@/features/cms/utils/contentTokens";
import { serverContentTokenValues } from "@/features/cms/utils/serverContentTokens";
import type { ShopLocale } from "@/lib/i18n/locales";

export type SitePageKind = "PAGE" | "POLICY";

/** A text page or policy as shoppers see it in a market (its own version, else the brand version). */
export type SitePage = {
  kind: SitePageKind;
  handle: string;
  path: string;
  locale: string;
  locales: string[];
  title: string;
  bodyHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
  /** Shopify template, e.g. "contact": the page also shows the market's contact details. */
  templateSuffix: string | null;
  updatedAt: string;
};

export type SitePageListItem = {
  kind: SitePageKind;
  handle: string;
  path: string;
  /** Store policy type (Policies in the admin); null for a plain page. */
  policyType: string | null;
  locales: string[];
  titles: Record<string, string>;
  updatedAt: string;
};

/** The page in this market and language; null when it does not exist (or is hidden) there. */
export const fetchSitePage = cache(
  async (
    kind: SitePageKind,
    handle: string,
    locale: string,
    zoneCode: string,
  ) => {
    const qs = new URLSearchParams({
      locale,
      ...(zoneCode ? { zoneCode } : {}),
    });
    try {
      const page = await apiGet<SitePage>(
        `/storefront/website/pages/${kind}/${encodeURIComponent(handle)}?${qs.toString()}`,
        { skipAuth: true },
      );
      return page ? withContentTokens(page, await serverContentTokenValues(locale as ShopLocale, zoneCode)) : page;
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) return null;
      throw error;
    }
  },
);

/**
 * The page's text with `{deliveryDays}` / `{freeDeliveryThreshold}` filled from its market (B13-4):
 * every page, policy, FAQ and contact details goes through `fetchSitePage`. A sentence naming a
 * value the market lacks is left out (`contentTokens.ts`).
 */
export function withContentTokens<P extends Pick<SitePage, "title" | "bodyHtml">>(page: P, values: ContentTokenValues): P {
  return { ...page, title: fillContentText(page.title, values), bodyHtml: fillContentHtml(page.bodyHtml ?? "", values) };
}

/** A saved version shown from a signed admin preview link (not live). */
export type SitePagePreview = SitePage & {
  preview: {
    versionId: string;
    number: number;
    label: string;
    status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "RETIRED";
    effectiveFrom: string | null;
    scope: "BRAND" | "MARKET";
  };
};

export type SitePagePreviewParams = {
  previewVersion: string;
  previewExp: string;
  previewToken: string;
};

/** Reads the preview parameters of a page address; null when absent. */
export function previewParamsFrom(
  searchParams: Record<string, string | string[] | undefined>,
): SitePagePreviewParams | null {
  const one = (k: string) => {
    const v = searchParams[k];
    return typeof v === "string" ? v : undefined;
  };
  const previewVersion = one("previewVersion");
  const previewExp = one("previewExp");
  const previewToken = one("previewToken");
  return previewVersion && previewExp && previewToken
    ? { previewVersion, previewExp, previewToken }
    : null;
}

/** The version's text; null when the link is wrong or expired. Never cached. */
export async function fetchSitePagePreview(
  params: SitePagePreviewParams,
  locale: string,
): Promise<SitePagePreview | null> {
  const qs = new URLSearchParams({ ...params, locale });
  try {
    return await apiGet<SitePagePreview>(
      `/storefront/website/pages/preview?${qs.toString()}`,
      { skipAuth: true },
    );
  } catch (error) {
    if (
      error instanceof ApiClientError &&
      (error.status === 404 || error.status === 400)
    )
      return null;
    throw error;
  }
}

/** Policy types the website links by name (OTHER is not one page). */
export const POLICY_TYPES = ["SHIPPING", "REFUND", "EXCHANGE", "PRIVACY", "TERMS", "CONTACT"] as const;
export type PolicyType = (typeof POLICY_TYPES)[number];

/** The market's published page per policy type: a site path, or missing when it has none. */
export type MarketPolicies = Partial<Record<PolicyType, string>>;

/** Keeps the known types whose value is a site path; anything else is not a link. */
export function readMarketPolicies(raw: unknown): MarketPolicies {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: MarketPolicies = {};
  for (const type of POLICY_TYPES) {
    const path = (raw as Record<string, unknown>)[type];
    if (typeof path === "string" && path.startsWith("/") && !path.startsWith("//")) out[type] = path;
  }
  return out;
}

/** The market's policy pages, one per type (UAE-G457). */
export async function fetchMarketPolicies(zoneCode: string): Promise<MarketPolicies> {
  const data = await apiGet<{ policies?: unknown }>(
    `/storefront/website/pages?zoneCode=${encodeURIComponent(zoneCode)}`,
    { skipAuth: true },
  );
  return readMarketPolicies(data.policies);
}

/** Pages and policies shown in the market (sitemap). */
export async function fetchSitePages(
  zoneCode: string,
): Promise<SitePageListItem[]> {
  const qs = zoneCode ? `?zoneCode=${encodeURIComponent(zoneCode)}` : "";
  const data = await apiGet<{ items?: SitePageListItem[] }>(
    `/storefront/website/pages${qs}`,
    {
      skipAuth: true,
    },
  );
  return data.items ?? [];
}
