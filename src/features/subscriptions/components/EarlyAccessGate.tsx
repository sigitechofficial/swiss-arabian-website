"use client";

import { useMemo, type ReactNode } from "react";
import { ProductSourceContext, type ProductSource } from "@/features/catalog/hooks/productSource";
import { ApiClientError } from "@/lib/api/apiError";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMarketDate } from "@/lib/format/marketDate";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

import { getEarlyAccessProduct } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSubscriptionMarket } from "../hooks/useSubscriptionContext";
import { SubscriptionErrorNotice } from "./SubscriptionStates";

/** The backend's answer when the launch is not open to this shopper (or not a launch). */
function notOpen(error: unknown): boolean {
  return error instanceof ApiClientError && (error.status === 404 || error.code === "EARLY_ACCESS_NOT_OPEN");
}

/**
 * `/early-access/[slug]` (signed in): a launch's product page for a subscriber while its
 * early-access window is open. The product page loads the product from the signed-in early-access
 * source (the public catalogue holds it back until its public date); everyone else is told it is
 * not open to them and where to look instead.
 */
export function EarlyAccessGate({ slug, children }: { slug: string; children: ReactNode }) {
  const t = useShopCopy();
  const language = useShopLocale();
  const locale = intlLocale(language);
  const timeZone = useMarketTimeZone();
  const market = useSubscriptionMarket();
  const zoneCode = market.status === "ready" ? market.market.zoneCode : "";
  const query = useApiQuery(
    subscriptionKeys.earlyAccessProduct(slug, zoneCode, language),
    () => getEarlyAccessProduct(slug, zoneCode, language),
    { enabled: Boolean(zoneCode), retry: false },
  );
  const source = useMemo<ProductSource>(
    () => ({
      key: `early-access:${language}`,
      fetch: (routeSlug, context) => getEarlyAccessProduct(routeSlug, context.zoneCode || zoneCode, language),
    }),
    [language, zoneCode],
  );

  if (market.status === "unavailable") {
    return <EarlyAccessNotOpen slug={slug} />;
  }
  if (query.isError) {
    return notOpen(query.error) ? (
      <EarlyAccessNotOpen slug={slug} />
    ) : (
      <div className="mx-auto w-full max-w-[720px] px-5 py-12">
        <SubscriptionErrorNotice error={query.error} fallback={t("subs.earlyAccess.loadFailed")} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (!query.data) {
    return query.isSuccess ? (
      <EarlyAccessNotOpen slug={slug} />
    ) : (
      <div className="mx-auto w-full max-w-[720px] px-5 py-16 text-center text-sm text-sa-secondary" role="status">
        {t("subs.earlyAccess.loading")}
      </div>
    );
  }
  const publicDate = formatMarketDate(query.data.earlyAccess.publicAt, locale, timeZone, {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });
  return (
    <ProductSourceContext.Provider value={source}>
      <div
        data-testid="early-access-banner"
        className="mx-auto mt-4 flex w-[min(100%-2.5rem,1200px)] flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-sa-border bg-section-soft px-4 py-3 text-sm text-sa-primary"
      >
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--sa-action-success)_14%,transparent)] px-3 py-1 text-xs font-semibold text-[var(--sa-action-success)]">
          <span className="size-2 rounded-full bg-[var(--sa-action-success)]" aria-hidden="true" />
          {t("subs.earlyAccess.badge")}
        </span>
        <span className="min-w-0">{t("subs.earlyAccess.banner", { date: publicDate })}</span>
      </div>
      {children}
    </ProductSourceContext.Provider>
  );
}

function EarlyAccessNotOpen({ slug }: { slug: string }) {
  const t = useShopCopy();
  return (
    <section data-testid="early-access-not-open" className="mx-auto flex w-full max-w-[640px] flex-col items-start gap-3 px-5 py-14">
      <h1 className="m-0 text-2xl font-semibold">{t("subs.earlyAccess.notOpen.title")}</h1>
      <p className="m-0 text-sm text-sa-secondary">{t("subs.earlyAccess.notOpen.text")}</p>
      <div className="flex flex-wrap gap-3">
        <LocaleLink
          href={`/products/${encodeURIComponent(slug)}`}
          className="inline-flex h-11 items-center rounded-full bg-terra px-5 text-sm font-semibold text-white no-underline"
        >
          {t("subs.earlyAccess.notOpen.product")}
        </LocaleLink>
        <LocaleLink
          href="/account/subscription"
          className="inline-flex h-11 items-center rounded-full border border-terra px-5 text-sm font-semibold text-terra no-underline"
        >
          {t("subs.earlyAccess.notOpen.account")}
        </LocaleLink>
      </div>
    </section>
  );
}
