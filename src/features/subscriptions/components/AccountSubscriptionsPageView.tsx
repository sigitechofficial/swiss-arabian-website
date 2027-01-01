"use client";

import { accountButton, accountChip, accountPageHeading, accountText, accountTextMuted } from "@/styles/accountChrome";
import { Repeat } from "lucide-react";
import { AccountEmptyBlock } from "@/features/account/components/AccountEmptyBlock";
import { useMemo, useState } from "react";

import { PageLoading } from "@/components/ui/PageLoading";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import type { MessageKey, Translator } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { accountContainer } from "@/features/account/constants/accountLayout";

import { listMySubscriptionsView } from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSubscriptionSettings } from "../hooks/useSubscriptionContext";
import { SubscriptionErrorNotice, SubscriptionMarketUnavailable } from "./SubscriptionStates";
import { SubscriptionTestClockBanner } from "./SubscriptionTestClockBanner";
import { SubscriberBenefitsPanel } from "./SubscriberBenefitsPanel";
import { audienceLabel, modeLabel, statusLabel, subscriptionPriceLines } from "../utils/subscriptionRules";
import type { SubscriptionStatus, SubscriptionSummary } from "../types/subscription.types";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatMarketDate } from "@/lib/format/marketDate";
import { formatMoney } from "@/lib/format/money";
import { subscriptionStatusTone } from "../utils/subscriptionStatusTone";
import { tileGround } from "@/styles/productCard";

type ListFilter = "all" | SubscriptionStatus;

/** One tab per status after "All", so the tabs' numbers always add up to it. */
const STATUS_TABS: ReadonlyArray<{ status: SubscriptionStatus; label: MessageKey; empty: MessageKey }> = [
  { status: "ACTIVE", label: "subs.status.active", empty: "subs.emptyActive" },
  { status: "PENDING_ACTIVATION", label: "subs.filterPending", empty: "subs.emptyPending" },
  { status: "PAUSED", label: "subs.status.paused", empty: "subs.emptyPaused" },
  { status: "CANCELLED", label: "subs.status.cancelled", empty: "subs.emptyCancelled" },
];

export function AgreementPrice({ item }: { item: Pick<SubscriptionSummary, "amount" | "currencyCode" | "shippingMode" | "shippingAmount" | "monthlyTotal"> }) {
  const t = useShopCopy();
  const price = subscriptionPriceLines(item, t);
  if (!price.available) {
    return <p className="mt-2">{t("subs.accepted.unavailable")}</p>;
  }
  return (
    <div className="mt-2">
      <p>{t("subs.accepted.subscription", { amount: formatMoney(item.amount, item.currencyCode) })}</p>
      <p>
        {t("subs.accepted.shipping", {
          amount: item.shippingMode === "EXTRA_FIXED" ? formatMoney(item.shippingAmount ?? "", item.currencyCode) : t("subs.includedLower"),
        })}
      </p>
      <p>{t("subs.accepted.total", { amount: formatMoney(price.totalAmount, item.currencyCode) })}</p>
    </div>
  );
}

function money(currency: string, amount: string) {
  return formatMoney(amount, currency);
}

function billingNote(item: SubscriptionSummary, t: Translator, locale: string, timeZone: string) {
  if (item.status === "PENDING_ACTIVATION") return t("subs.note.pending");
  if (item.status === "PAUSED") return t("subs.note.paused");
  if (item.status === "CANCELLED") {
    // U106: when it ended, and that nothing more is charged.
    if (!item.cancelledAt) return t("subs.detail.noFurtherPayments");
    const date = formatMarketDate(item.cancelledAt, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return t("subs.note.cancelledOn", { date });
  }
  const nextCharge = item.nextChargeAt ?? (item.status === "ACTIVE" ? item.nextBillingAt : null);
  if (nextCharge) {
    const date = formatMarketDate(nextCharge, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return t("subs.note.next", { date });
  }
  return t("subs.note.none");
}

export function AccountSubscriptionsPageView() {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  // The address's market; the list is always available to existing subscribers.
  // New sign-up links show only while the market sells subscriptions.
  const settings = useSubscriptionSettings();
  const zoneCode = settings.status === "ready" ? settings.market.zoneCode : "";
  const signupsOpen = settings.status === "ready" && settings.settings.enabled;
  const list = useApiQuery(subscriptionKeys.mineView(zoneCode), () => listMySubscriptionsView(zoneCode), {
    enabled: Boolean(zoneCode),
  });
  const [filter, setFilter] = useState<ListFilter>("all");
  const items = list.data?.items ?? [];
  // No subscription at all yet: no counters or filters, just the one empty block.
  const hasNone = list.isSuccess && items.length === 0;
  const active = items.filter((item) => item.status === "ACTIVE");
  const pending = items.filter((item) => item.status === "PENDING_ACTIVATION");
  const visible = filter === "all" ? items : items.filter((item) => item.status === filter);
  // An empty tab speaks of that tab only: "no subscriptions" is true only when there are none at all.
  const openTab = STATUS_TABS.find((tab) => tab.status === filter);
  const emptyText = items.length > 0 && openTab ? t(openTab.empty) : t("subs.empty");
  const monthly = useMemo(() => {
    const totals = active
      .map((item) => subscriptionPriceLines(item, t))
      .filter((price) => price.available);
    if (totals.length === 0 || !active[0]) return null;
    const sum = totals.reduce((total, price) => total + Number(price.totalAmount), 0);
    return formatMoney(sum, active[0].currencyCode);
  }, [active, t]);

  return (
    <AccountPageShell>
      <div className={`${accountContainer} flex flex-col gap-6 pt-7 pb-16 text-[#2B1D17] sm:pt-8`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[640px] flex-col gap-2">
            <h1 className={`${accountPageHeading} in-[[data-brand=sapil]]:text-display in-[[data-brand=sapil]]:font-semibold in-[[data-brand=sapil]]:tracking-[-0.01em]`}>{t("account.tab.subscriptions")}</h1>
            <p className={`m-0 ${accountTextMuted}`}>{t("subs.intro")}</p>
          </div>
          {/* One way to the plans: here once there is a subscription, in the empty block before. */}
          {signupsOpen && items.length > 0 ? (
            <LocaleLink href="/subscriptions#plans" className={accountButton}>
              {t("subs.new")}
            </LocaleLink>
          ) : null}
        </div>

        <SubscriptionTestClockBanner testClock={list.data?.testClock} />
        {hasNone ? null : <SubscriberBenefitsPanel signupsOpen={signupsOpen} />}
        {settings.status === "unavailable" ? <SubscriptionMarketUnavailable /> : null}
        {settings.status === "error" ? (
          <SubscriptionErrorNotice error={settings.error} fallback={t("subs.gate.failed")} onRetry={settings.retry} />
        ) : null}
        {settings.status === "pending" || list.isLoading ? <PageLoading shape="list" label={t("subs.loading")} /> : null}
        {list.isError ? (
          <SubscriptionErrorNotice error={list.error} fallback={t("subs.loadFailed")} onRetry={() => void list.refetch()} />
        ) : null}

        {hasNone ? (
          // Nothing yet: one block, what subscribers get as rows, and the one button (owner, 2027-01-01).
          <AccountEmptyBlock
            icon={Repeat}
            title={t("subs.empty")}
            action={signupsOpen ? { label: t("subs.benefits.join.cta"), href: "/subscriptions#plans" } : undefined}
          >
            <SubscriberBenefitsPanel signupsOpen={signupsOpen} embedded />
          </AccountEmptyBlock>
        ) : null}

        {list.isSuccess && !hasNone ? (
          <>
            <section aria-label={t("subs.overview")} className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <Overview
                label={t("subs.ov.active")}
                value={t("subs.ov.activeCount", { count: active.length })}
                hint={active.length > 0 ? t("subs.ov.activeHint") : null}
              />
              <Overview label={t("subs.ov.monthly")} value={monthly ?? "—"} hint={t("subs.ov.monthlyHint")} />
              {pending.length > 0 ? (
                <Overview label={t("subs.ov.waiting")} value={t("subs.ov.pendingCount", { count: pending.length })} hint={t("subs.ov.waitingHint")} />
              ) : null}
            </section>
            <div role="tablist" aria-label={t("subs.filter")} className="-mt-2 flex flex-wrap gap-2">
              <FilterTab label={t("payments.filter.all")} count={items.length} on={filter === "all"} onPick={() => setFilter("all")} />
              {STATUS_TABS.map((tab) => (
                <FilterTab
                  key={tab.status}
                  label={t(tab.label)}
                  count={items.filter((item) => item.status === tab.status).length}
                  on={filter === tab.status}
                  onPick={() => setFilter(tab.status)}
                />
              ))}
            </div>
            {visible.length === 0 ? (
              <p className={`m-0 ${accountText}`}>{emptyText}</p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-5 p-0">
                {visible.map((item) => {
                  const price = subscriptionPriceLines(item, t);
                  const pendingCard = item.status === "PENDING_ACTIVATION";
                  const closed = item.status === "CANCELLED";
                  return (
                    <li key={item.id} className="flex flex-col overflow-hidden rounded-[20px] border border-[#E6DCCB] bg-white">
                      <div className={`relative flex h-[170px] items-center justify-center overflow-hidden ${item.imageUrl ? `${tileGround} border-b border-[#EFE6D8] bg-white` : pendingCard ? "bg-[#F3EEE6]" : "bg-[#F1E6D6]"}`}>
                        {item.imageUrl ? (
                          <MediaImage src={item.imageUrl} alt="" width={360} height={360} className="h-full w-full object-contain p-6" />
                        ) : (
                          <FragrancePair muted={pendingCard} />
                        )}
                        <span className={`absolute top-3.5 start-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold ${subscriptionStatusTone(pendingCard ? "PENDING_ACTIVATION" : item.status).text}`}>
                          <span className={`size-2 rounded-full ${subscriptionStatusTone(pendingCard ? "PENDING_ACTIVATION" : item.status).dot}`} />
                          {statusLabel(item.status, t)}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-3.5 px-[22px] py-5">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-medium tracking-[0.08em] text-[#6E5A50]">{item.audience ? `${audienceLabel(item.audience, t)} · ` : ""}{modeLabel(item.selectionMode, t)}</span>
                          <span className="text-lg font-semibold">{item.planName?.trim() || t("subs.detail.title")}</span>
                        </div>
                        {/* U106: a cancelled plan charges nothing: its old price is muted and not broken down. */}
                        <div className={`flex items-baseline gap-1.5 ${closed ? "text-[#8A7768]" : ""}`}>
                          <span className={closed ? "text-lg font-medium" : "text-display-sm font-semibold"}>{price.available ? money(item.currencyCode, price.totalAmount) : "—"}</span>
                          <span className="text-sm text-[#6E5A50]">{t("subs.perMonth")}</span>
                        </div>
                        {closed ? null : (
                        <dl className="m-0 flex flex-col gap-2 rounded-xl bg-[#F8F4EC] p-3.5 text-sm">
                          <div className="flex justify-between gap-3"><dt className="text-[#6E5A50]">{t("subs.planPrice")}</dt><dd className="m-0 font-medium">{formatMoney(item.amount, item.currencyCode)}</dd></div>
                          <div className="flex justify-between gap-3"><dt className="text-[#6E5A50]">{t("orders.shipping")}</dt><dd className={`m-0 font-medium ${item.shippingMode === "EXTRA_FIXED" ? "text-[#2B1D17]" : "text-[#1F5B30]"}`}>{item.shippingMode === "EXTRA_FIXED" ? formatMoney(item.shippingAmount ?? "", item.currencyCode) : t("subs.included")}</dd></div>
                        </dl>
                        )}
                        <p className={`m-0 text-label ${pendingCard ? "text-[#7A4B0B]" : "text-[#5A463C]"}`}>{billingNote(item, t, locale, timeZone)}</p>
                        <LocaleLink href={`/account/subscription/${item.id}`} className={`mt-auto inline-flex h-11 items-center justify-center rounded-full px-4 text-sm font-semibold no-underline ${pendingCard || closed ? "border border-[#C9B49C] bg-white text-[#2B1D17]" : "bg-[#8E4636] text-white"}`}>
                          {t("subs.viewAgreement")}
                        </LocaleLink>
                      </div>
                    </li>
                  );
                })}
                {signupsOpen ? (
                  <li className="flex min-h-[300px] rounded-[20px] border-2 border-dashed border-[#D9CBB6]">
                    <LocaleLink href="/subscriptions#plans" className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-[#2B1D17] no-underline">
                      <span className="flex size-14 items-center justify-center rounded-full bg-[#F1E6D6] text-2xl font-medium text-[#8E4636]">+</span>
                      <strong className="text-title-sm font-semibold">{t("subs.another")}</strong>
                      <span className="max-w-[240px] text-sm text-[#6E5A50]">{t("subs.anotherText")}</span>
                    </LocaleLink>
                  </li>
                ) : null}
              </ul>
            )}
          </>
        ) : null}
      </div>
    </AccountPageShell>
  );
}

function Overview({ label, value, hint }: { label: string; value: string; hint: string | null }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-5 in-[[data-brand=sapil]]:rounded-2xl in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-[#E6DCCB] in-[[data-brand=sapil]]:shadow-none">
      <span className={accountTextMuted}>{label}</span>
      <span className="text-title font-medium in-[[data-brand=sapil]]:text-2xl in-[[data-brand=sapil]]:font-semibold">{value}</span>
      {hint ? <span className={accountTextMuted}>{hint}</span> : null}
    </div>
  );
}

function FilterTab({ label, count, on, onPick }: { label: string; count: number; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onPick} className={`${accountChip} gap-1.5`}>
      {label} <span className="opacity-75">{count}</span>
    </button>
  );
}

function FragrancePair({ muted }: { muted: boolean }) {
  return (
    <svg width="140" height="120" viewBox="0 0 200 160" aria-hidden="true" style={{ opacity: muted ? 0.55 : 1 }}>
      <rect x="58" y="18" width="22" height="20" rx="4" fill="#C9A46A" />
      <rect x="40" y="42" width="58" height="90" rx="14" fill="#8E4636" />
      <rect x="118" y="8" width="16" height="24" rx="4" fill="#2B1D17" />
      <rect x="104" y="36" width="44" height="100" rx="8" fill="#C9A46A" />
    </svg>
  );
}
