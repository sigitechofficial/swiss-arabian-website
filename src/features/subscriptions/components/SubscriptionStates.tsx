"use client";

import type { ReactNode } from "react";

import { PageLoading } from "@/components/ui/PageLoading";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import {
  programNameFrom,
  useSubscriptionSettings,
  type SubscriptionMarket,
} from "../hooks/useSubscriptionContext";
import type { StorefrontSubscriptionSettings } from "../types/subscription.types";
import { isSubscriptionFeatureDisabled, marketMismatch } from "../utils/subscriptionErrors";

const BOX = "flex flex-col gap-3 rounded-[20px] border border-[var(--line,#d9ccb4)] bg-white px-6 py-8";
const ACTION =
  "inline-flex min-h-11 w-fit items-center rounded-full border border-[var(--ink,#241f1b)] px-5 text-sm font-semibold text-[var(--ink,#241f1b)] no-underline";

function reload() {
  window.location.reload();
}

/**
 * The page asked for another market than the one this address serves
 * (`STOREFRONT_MARKET_MISMATCH`): a stale market from an earlier visit or
 * another tab. Nothing was changed; reloading draws the page for this address.
 */
export function SubscriptionMarketMismatch() {
  const t = useShopCopy();
  return (
    <div className={BOX} role="alert">
      <p className="m-0 font-semibold">{t("subs.market.mismatchTitle")}</p>
      <p className="m-0 text-sm">{t("subs.market.mismatchText")}</p>
      <button type="button" className={ACTION} onClick={reload}>
        {t("subs.market.reload")}
      </button>
    </div>
  );
}

/** The address's market could not be confirmed (the market list failed or offers none here). */
export function SubscriptionMarketUnavailable() {
  const t = useShopCopy();
  return (
    <div className={BOX} role="alert">
      <p className="m-0 font-semibold">{t("subs.market.unavailableTitle")}</p>
      <p className="m-0 text-sm">{t("subs.market.unavailableText")}</p>
      <button type="button" className={ACTION} onClick={reload}>
        {t("subs.market.reload")}
      </button>
    </div>
  );
}

/** New sign-ups are switched off for this market (the admin's subscription setting). */
export function SubscriptionsNotOffered({ programName }: { programName: string }) {
  const t = useShopCopy();
  return (
    <div className={BOX} role="status">
      <p className="m-0 font-semibold">{t("subs.unavailable.title", { program: programName })}</p>
      <p className="m-0 text-sm">{t("subs.unavailable.text")}</p>
      <LocaleLink href="/" className={ACTION}>
        {t("subs.unavailable.home")}
      </LocaleLink>
    </div>
  );
}

/**
 * A failed subscription request, in words: the market mismatch has its own
 * state with a reload action; anything else shows the server's sentence (the
 * backend words every `SUB_*` code in the page's language), else `fallback`.
 */
export function SubscriptionErrorNotice({
  error,
  fallback,
  onRetry,
}: {
  error: unknown;
  fallback?: string;
  onRetry?: () => void;
}) {
  const t = useShopCopy();
  if (marketMismatch(error)) return <SubscriptionMarketMismatch />;
  return (
    <div className="flex flex-col gap-2" role="alert">
      <p className="m-0">{getUserFacingErrorMessage(error, fallback ?? null, t)}</p>
      {onRetry ? (
        <button type="button" className={ACTION} onClick={onRetry}>
          {t("subs.retryLoad")}
        </button>
      ) : null}
    </div>
  );
}

export type SubscriptionSignupContext = {
  market: SubscriptionMarket;
  settings: StorefrontSubscriptionSettings;
  programName: string;
};

/**
 * Sign-up pages (plans, plan, checkout) render only when the address's market
 * is confirmed and its subscription setting is on. Every other state has its
 * own words: loading, no market here, settings failed (retry), not offered.
 * `disabledByServer` is a sign-up call answered `SUB_FEATURE_DISABLED` after
 * the page loaded (the setting changed meanwhile).
 */
export function SubscriptionSignupGate({
  children,
  disabledByServer,
  wrap = (node) => node,
}: {
  children: (context: SubscriptionSignupContext) => ReactNode;
  disabledByServer?: unknown;
  wrap?: (node: ReactNode) => ReactNode;
}) {
  const t = useShopCopy();
  const settings = useSubscriptionSettings();
  const programName = programNameFrom(settings, t);
  // A state shown in place of the page keeps the page's one heading, the programme's name (UAE-G941:
  // the server sent the loading state with no h1).
  const page = (node: ReactNode) =>
    wrap(
      <>
        <h1 className="sr-only">{programName}</h1>
        {node}
      </>,
    );
  if (settings.status === "pending") return page(<PageLoading label={t("subs.gate.loading")} />);
  if (settings.status === "unavailable") return page(<SubscriptionMarketUnavailable />);
  if (settings.status === "error") {
    return page(
      <SubscriptionErrorNotice error={settings.error} fallback={t("subs.gate.failed")} onRetry={settings.retry} />,
    );
  }
  if (!settings.settings.enabled || (disabledByServer && isSubscriptionFeatureDisabled(disabledByServer))) {
    return page(<SubscriptionsNotOffered programName={programName} />);
  }
  return <>{children({ market: settings.market, settings: settings.settings, programName })}</>;
}
