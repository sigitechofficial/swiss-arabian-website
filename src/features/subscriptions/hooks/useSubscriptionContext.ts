"use client";

import { useApiQuery } from "@/lib/api/queryHooks";
import { brandFeatureEnabled } from "@/lib/brand/features";
import type { Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useAuthStore } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";

import { getSubscriptionSettings, listMySubscriptions } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import type { StorefrontSubscriptionSettings } from "../types/subscription.types";
import { isSubscriptionFeatureDisabled } from "../utils/subscriptionErrors";

/** The market of the address this website runs on, as subscription calls name it. */
export type SubscriptionMarket = {
  zoneCode: string;
  countryCode: string;
  currencyCode: string;
  zoneId: string | null;
  brandCode: string | null;
};

export type SubscriptionMarketState =
  | { status: "pending" }
  /** No market here (the market list failed, or the market lacks its country or currency). */
  | { status: "unavailable" }
  | { status: "ready"; market: SubscriptionMarket };

/**
 * The address's market, only once MarketProvider confirmed it from the brand's
 * market list. The market saved on an earlier visit is never used for
 * subscription calls: the backend refuses any market other than the one this
 * address serves (`STOREFRONT_MARKET_MISMATCH`). No market is ever invented.
 */
export function useSubscriptionMarket(): SubscriptionMarketState {
  const resolution = useUiStore((state) => state.marketResolution);
  const context = useUiStore((state) => state.catalogContext);
  if (resolution === "failed") return { status: "unavailable" };
  if (resolution !== "confirmed" || !context) return { status: "pending" };
  const zoneCode = context.zoneCode?.trim() ?? "";
  const countryCode = context.countryCode?.trim().toUpperCase() ?? "";
  const currencyCode = context.currencyCode?.trim().toUpperCase() ?? "";
  if (!zoneCode || !countryCode || !currencyCode) return { status: "unavailable" };
  return {
    status: "ready",
    market: {
      zoneCode,
      countryCode,
      currencyCode,
      zoneId: context.zoneId?.trim() || null,
      brandCode: context.brandCode?.trim() || null,
    },
  };
}

export type SubscriptionSettingsState =
  | { status: "pending" }
  | { status: "unavailable" }
  /** The settings request failed: an error state with retry, never "switched off". */
  | { status: "error"; error: unknown; retry: () => void }
  | { status: "ready"; market: SubscriptionMarket; settings: StorefrontSubscriptionSettings };

/**
 * The market's effective subscription settings (brand → market → default, from
 * `GET /storefront/subscription-settings`, worded in the page's language).
 * `settings.enabled` is the switch for new sign-ups; the build's brand feature
 * (`features.subscriptions`) only decides whether the code ships at all.
 */
export function useSubscriptionSettings({ enabled = true }: { enabled?: boolean } = {}): SubscriptionSettingsState {
  const market = useSubscriptionMarket();
  const language = useShopLocale();
  const zoneCode = market.status === "ready" ? market.market.zoneCode : "";
  const query = useApiQuery(
    subscriptionKeys.settings(zoneCode, language),
    () => getSubscriptionSettings(zoneCode, language),
    { enabled: enabled && Boolean(zoneCode), staleTime: 60_000 },
  );
  if (market.status !== "ready") return market;
  if (query.isError) {
    return { status: "error", error: query.error, retry: () => void query.refetch() };
  }
  if (!query.data) return { status: "pending" };
  return { status: "ready", market: market.market, settings: query.data };
}

/**
 * Whether new sign-ups are open: true or false once known, null while loading
 * or unknown. A sign-up call answered `SUB_FEATURE_DISABLED` counts as off
 * (the setting changed after the page loaded).
 */
export function signupsOpen(state: SubscriptionSettingsState, lastError?: unknown): boolean | null {
  if (lastError && isSubscriptionFeatureDisabled(lastError)) return false;
  if (state.status !== "ready") return null;
  return state.settings.enabled;
}

/**
 * The programme name shoppers see ("Scent Club"), from the admin's settings in
 * the page's language; the neutral "Subscription" wording when the brand or
 * market names none (or while the settings load).
 */
export function programNameFrom(settings: SubscriptionSettingsState, t: Translator): string {
  const name = settings.status === "ready" ? settings.settings.programName?.trim() : "";
  return name || t("subs.program.neutral");
}

export function useSubscriptionProgramName(): string {
  const t = useShopCopy();
  return programNameFrom(useSubscriptionSettings(), t);
}

/**
 * The account's subscription link: shown while the market sells subscriptions,
 * and always to a customer who already has one here (existing subscribers keep
 * managing theirs when sign-ups are switched off).
 */
export function useSubscriptionAccountLinkVisible(): boolean {
  // A build without the subscription storefront never asks (brand kill switch).
  const shipped = brandFeatureEnabled("subscriptions");
  const settings = useSubscriptionSettings({ enabled: shipped });
  const authed = useAuthStore((state) => state.isAuthenticated);
  const zoneCode = settings.status === "ready" ? settings.market.zoneCode : "";
  const open = settings.status === "ready" && settings.settings.enabled;
  const mine = useApiQuery(subscriptionKeys.mine(zoneCode), () => listMySubscriptions(zoneCode), {
    enabled: shipped && Boolean(zoneCode && authed && !open),
  });
  if (!shipped) return false;
  if (open) return true;
  // U108: a failed settings request (the shop briefly unreachable) must not hide the way to a
  // customer's subscriptions until the next reload; the page itself explains an unavailable market.
  if (settings.status === "error") return authed;
  return Boolean(mine.data && mine.data.length > 0);
}
