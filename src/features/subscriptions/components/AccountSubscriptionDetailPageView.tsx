"use client";

import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { PageLoading } from "@/components/ui/PageLoading";
import { useApiQuery } from "@/lib/api/queryHooks";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { intlLocale } from "@/lib/i18n/locales";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { localizeHref } from "@/lib/i18n/localePath";
import { getStripe } from "@/lib/stripe/getStripe";
import { listCustomerAddresses } from "@/features/account/api/customerAccount.service";
import { customerAccountKeys } from "@/features/account/api/customerAccount.keys";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { accountPanel, accountPanelBody, accountPrimaryCta, orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import { monthsFromAgreement, TRACKER_DELIVERY_LABEL, TRACKER_PAYMENT_LABEL, type SubscriptionMonthRow } from "../utils/subscriptionMonthlyTracker";
import { SubscriptionMonthlyTracker } from "./SubscriptionMonthlyTracker";
import { SubscriptionErrorNotice, SubscriptionMarketUnavailable } from "./SubscriptionStates";

import { SubscriptionManageSection } from "./SubscriptionManageSection";
import { SubscriptionPaymentMethodSection } from "./SubscriptionPaymentMethodSection";
import { SubscriptionDeliveryAddressSection } from "./SubscriptionDeliveryAddressSection";
import { subscriptionStatusTone } from "../utils/subscriptionStatusTone";
import { SubscriptionPaymentRecoverySection } from "./SubscriptionPaymentRecoverySection";
import { SubscriptionTestClockBanner } from "./SubscriptionTestClockBanner";
import {
  cancelSubscription,
  changeSelectionMode,
  completeRenewalAuthentication,
  getMySubscription,
  getSubscriptionConsent,
  getSubscriptionQueue,
  listPlanProducts,
  moveSubscriptionChargeDate,
  pauseSubscription,
  replaceSubscriptionQueue,
  resumeSubscription,
  retrySubscriptionPayment,
  skipSubscriptionMonth,
  startRenewalAuthentication,
} from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSubscriptionMarket, useSubscriptionSettings } from "../hooks/useSubscriptionContext";
import type { SubscriptionDetail, SubscriptionSelectionMode } from "../types/subscription.types";
import { authenticateRenewalPayment } from "../utils/renewalAuthentication";
import { subscriptionCheckoutPath } from "../utils/subscriptionCheckout";
import { lockedCycle } from "../utils/subscriptionErrors";
import { managementErrorMessage, showSubscriptionManagement } from "../utils/subscriptionManagement";
import {
  activeRegistrationConsent,
  audienceLabel,
  isSubscriptionAudience,
  modeLabel,
  moveVariant,
  queueRowLocked,
  queueRows,
  removeVariant,
  selectVariant,
  statusLabel,
  subscriptionPriceLines,
} from "../utils/subscriptionRules";
import { renewalNotice, subscriptionEventLabel } from "../utils/subscriptionWording";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatMarketDate } from "@/lib/format/marketDate";
import { formatMoney } from "@/lib/format/money";

type Props = { id: string };

/**
 * One subscription in the account. Available to an existing subscriber
 * whatever the market's sign-up setting; every control shows from its
 * `actions` flag only. Calls name the market of this address.
 */
export function AccountSubscriptionDetailPageView({ id }: Props) {
  const market = useSubscriptionMarket();
  const t = useShopCopy();
  if (market.status === "ready") return <SubscriptionDetailPage id={id} zoneCode={market.market.zoneCode} brandCode={market.market.brandCode ?? ""} />;
  return (
    <AccountPageShell>
      <div className={`${accountContainer} flex flex-col gap-6 pt-7 pb-16 text-[#2B1D17] sm:pt-8`}>
        {market.status === "pending" ? <PageLoading label={t("subs.detail.loading")} /> : <SubscriptionMarketUnavailable />}
      </div>
    </AccountPageShell>
  );
}

function SubscriptionDetailPage({ id, zoneCode, brandCode }: { id: string; zoneCode: string; brandCode: string }) {
  const timeZone = useMarketTimeZone();
  const queryClient = useQueryClient();
  const t = useShopCopy();
  const locale = useShopLocale();
  const pathname = usePathname() || "/";
  const settings = useSubscriptionSettings();
  const queueLimit = settings.status === "ready" ? settings.settings.queueLimit : null;
  const detail = useApiQuery(subscriptionKeys.detail(id, zoneCode), () => getMySubscription(id, zoneCode), {
    enabled: Boolean(id),
  });
  const actions = detail.data?.actions;
  const consent = useApiQuery(
    subscriptionKeys.consent(zoneCode, brandCode, "CARD_MANDATE", detail.data?.planCode ?? ""),
    // Replacing the card is accepted under the card authorisation, not the registration terms (7a),
    // filled for this agreement's plan.
    () => getSubscriptionConsent(zoneCode, "CARD_MANDATE", detail.data?.planCode ?? null),
    { enabled: actions?.canReplacePaymentMethod === true },
  );
  const activeConsent = consent.isSuccess ? activeRegistrationConsent(consent.data) : null;
  // The market's cancellation wording (decision 7), shown in the cancel step when published.
  const cancellation = useApiQuery(
    subscriptionKeys.consent(zoneCode, brandCode, "CANCELLATION", detail.data?.planCode ?? ""),
    () => getSubscriptionConsent(zoneCode, "CANCELLATION", detail.data?.planCode ?? null),
    { enabled: actions?.canCancel === true },
  );
  const cancellationNotice = cancellation.isSuccess ? activeRegistrationConsent(cancellation.data) : null;
  const savedAudience = isSubscriptionAudience(detail.data?.audience) ? detail.data.audience : undefined;
  const products = useApiQuery(
    subscriptionKeys.products(detail.data?.planCode ?? "", zoneCode, savedAudience ?? ""),
    () => listPlanProducts(detail.data!.planCode, zoneCode, savedAudience),
    { enabled: Boolean(detail.data?.planCode && actions?.canEditQueue && detail.data.selectionMode !== "SURPRISE") },
  );
  // The editable queue and how far it is locked (charged, paid or skipped months).
  const queue = useApiQuery(subscriptionKeys.queue(id, zoneCode), () => getSubscriptionQueue(id, zoneCode), {
    enabled: actions?.canEditQueue === true,
  });
  const addresses = useApiQuery(customerAccountKeys.addresses(), listCustomerAddresses);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ err: unknown; fallback: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const lockedThrough = queue.data?.lockedThroughCycle ?? 0;
  const savedIds = queueRows(queue.data ?? detail.data?.queue).map((row) => row.variantId);
  const selected = draft ?? savedIds;
  const allowed = new Set((products.data ?? []).map((item) => item.variantId));
  savedIds.forEach((variantId) => allowed.add(variantId));
  const address = addresses.data?.find((item) => item.id === detail.data?.customerAddressId);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.detail(id, zoneCode) });
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.queue(id, zoneCode) });
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
  }

  function showError(err: unknown, fallback: string) {
    setError(null);
    setFailure({ err, fallback });
  }

  async function saveQueue() {
    if (queueLimit == null) return;
    if (detail.data?.selectionMode === "QUEUE" && selected.length > queueLimit) {
      setError(t("subs.detail.queueLimit", { limit: queueLimit }));
      return;
    }
    setBusy(true);
    setError(null);
    setFailure(null);
    try {
      await replaceSubscriptionQueue(id, zoneCode, selected);
      setDraft(null);
      await refresh();
    } catch (err) {
      const month = lockedCycle(err);
      if (month != null) {
        // A month was charged meanwhile: show what is locked now.
        setDraft(null);
        setError(t("subs.detail.cycleLocked", { month }));
        await refresh();
      } else {
        showError(err, t("subs.detail.queueFailed"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function switchMode(mode: SubscriptionSelectionMode) {
    setBusy(true);
    setError(null);
    setFailure(null);
    try {
      await changeSelectionMode(id, zoneCode, mode);
      setDraft(null);
      await refresh();
    } catch (err) {
      const month = lockedCycle(err);
      if (month != null) {
        setError(t("subs.detail.cycleLocked", { month }));
        await refresh();
      } else {
        showError(err, t("subs.detail.modeFailed"));
      }
    } finally {
      setBusy(false);
    }
  }

  async function authenticateRenewal() {
    const result = await authenticateRenewalPayment({
      start: () => startRenewalAuthentication(id, zoneCode),
      complete: () => completeRenewalAuthentication(id, zoneCode),
      loadStripe: (publishableKey) => getStripe(publishableKey),
    });
    if (result.kind === "completed") {
      queryClient.setQueryData<SubscriptionDetail>(subscriptionKeys.detail(id, zoneCode), result.detail);
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
    }
    return result;
  }

  async function runManagement(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(managementErrorMessage(err, t));
      throw err;
    } finally {
      setBusy(false);
    }
  }

  const months = detail.data ? monthsFromAgreement(detail.data, locale, timeZone) : [];
  const currentMonth = [...months].reverse().find((row) => row.orderId) ?? months.find((row) => row.payment === "PROCESSING") ?? months[0];
  const price = detail.data ? subscriptionPriceLines(detail.data, t) : null;
  const completed = months.filter((row) => row.payment === "PAID").length;
  // Paused billing days are not plan months.
  const planMonths = months.filter((row) => row.payment !== "PAUSED").length;
  const nextBox = months.find((row) => row.payment === "UPCOMING" && row.billingDate) ?? null;
  const dateTag = locale === "en" ? "en-GB" : intlLocale(locale);
  const longTag = locale === "en" ? "en-AE" : intlLocale(locale);
  const shortDate = (iso: string) => formatMarketDate(iso, dateTag, timeZone, { day: "numeric", month: "short", year: "numeric" });
  const renewal = detail.data ? renewalNotice(detail.data.renewal, t, shortDate) : null;
  // While paused the stored billing day is not a charge date: show the first charge after the pause.
  const nextCharge = detail.data
    ? (detail.data.nextChargeAt ?? (detail.data.status === "ACTIVE" ? detail.data.nextBillingAt : null))
    : null;

  return (
    <AccountPageShell>
      <div className={`${accountContainer} flex flex-col gap-6 pt-7 pb-16 text-[#2B1D17] sm:pt-8`}>
        {detail.isLoading ? <PageLoading label={t("subs.detail.loading")} /> : null}
        {detail.isError ? (
          <SubscriptionErrorNotice error={detail.error} fallback={t("subs.detail.loadFailed")} onRetry={() => void detail.refetch()} />
        ) : null}
        {detail.data ? (
          <>
            <div className="flex flex-col gap-3.5">
              <LocaleLink href="/account/subscription" className="inline-flex min-h-8 items-center self-start text-sm font-semibold text-[#8E4636] no-underline">
                {t("subs.detail.all")}
              </LocaleLink>
              <SubscriptionTestClockBanner testClock={detail.data.testClock} />
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="m-0 text-[2rem] font-semibold tracking-[-0.01em]">
                      {detail.data.planName?.trim() ||
                        (detail.data.audience === "WOMEN"
                          ? t("subs.detail.titleWomen")
                          : detail.data.audience === "MEN"
                            ? t("subs.detail.titleMen")
                            : t("subs.detail.title"))}
                    </h1>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium ${subscriptionStatusTone(detail.data.status).chip} ${subscriptionStatusTone(detail.data.status).text}`}>
                      <span className={`size-2 rounded-full ${subscriptionStatusTone(detail.data.status).dot}`} />
                      {statusLabel(detail.data.status, t)}
                    </span>
                  </div>
                  <p className="m-0 text-[15px] text-[#6E5A50]">
                    {detail.data.audience ? `${audienceLabel(detail.data.audience, t)} · ` : ""}{modeLabel(detail.data.selectionMode, t)}
                  </p>
                </div>
              </div>
            </div>
            <section aria-label={t("subs.detail.summary")} className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4">
              <Summary
                label={t("subs.detail.monthlyTotalCaps")}
                value={price?.available ? formatMoney(price.totalAmount, detail.data.currencyCode) : "—"}
                hint={t("subs.detail.totalHint", {
                  fragrance: formatMoney(detail.data.amount, detail.data.currencyCode),
                  shipping:
                    detail.data.shippingMode === "EXTRA_FIXED"
                      ? t("subs.detail.shippingAmount", { amount: formatMoney(detail.data.shippingAmount ?? "", detail.data.currencyCode) })
                      : t("subs.detail.shippingIncluded"),
                })}
              />
              {detail.data.status === "CANCELLED" ? (
                // A cancelled plan has no next billing at all: say when it ended and that nothing more is charged.
                <Summary
                  label={t("subs.detail.cancelledOnCaps")}
                  value={detail.data.cancelledAt ? shortDate(detail.data.cancelledAt) : t("subs.status.cancelled")}
                  hint={t("subs.detail.noFurtherPayments")}
                />
              ) : (
              <Summary
                label={t("subs.detail.nextBillingCaps")}
                value={
                  nextCharge
                    ? formatMarketDate(nextCharge, dateTag, timeZone, { day: "numeric", month: "short", year: "numeric" })
                    : t("subs.detail.notScheduled")
                }
                hint={
                  nextCharge
                    ? detail.data.status === "PAUSED"
                      ? t("subs.note.resumesCharge", {
                          date: formatMarketDate(nextCharge, longTag, timeZone, { year: "numeric", month: "long", day: "numeric" }),
                        })
                      : t("subs.note.chargeAmount", { amount: price?.available ? formatMoney(price.totalAmount, detail.data.currencyCode) : "" })
                    : detail.data.status === "PENDING_ACTIVATION"
                      ? t("subs.detail.noPayment")
                      : t("subs.detail.nextSaved")
                }
              />
              )}
              <Summary
                label={t("subs.detail.progressCaps")}
                value={
                  // U97: a cancelled plan has no remaining months to count against ("1 of 1").
                  detail.data.status === "CANCELLED"
                    ? t("subs.detail.monthsPaid", { count: completed })
                    : t("subs.detail.progress", { done: completed, total: planMonths })
                }
                hint={detail.data.status === "CANCELLED" ? t("subs.detail.endedOnCancel") : t("subs.detail.progressHint")}
              />
              <Summary
                label={t("subs.detail.choiceCaps")}
                value={modeLabel(detail.data.selectionMode, t)}
                hint={audienceLabel(detail.data.audience, t)}
              />
            </section>
            {actions?.canContinueCheckout ? (
              <section className={`${orderNotice} ${orderNoticeTone.info} flex flex-col gap-3`} aria-labelledby="continue-checkout">
                <h2 id="continue-checkout" className="m-0 text-base font-semibold">{t("subs.detail.continueTitle")}</h2>
                <p className="m-0 text-sm">{t("subs.detail.continueText")}</p>
                <LocaleLink
                  href={subscriptionCheckoutPath(detail.data.planCode, detail.data.id)}
                  className={`${accountPrimaryCta} w-fit no-underline max-[599px]:w-full`}
                >
                  {t("subs.detail.continueCheckout")}
                </LocaleLink>
              </section>
            ) : null}
            {renewal ? (
              <p className={`${orderNotice} ${renewal.tone === "warning" ? orderNoticeTone.error : orderNoticeTone.info}`} role="status">
                {renewal.text}
              </p>
            ) : null}
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-6">
                {currentMonth ? <MonthHero month={currentMonth} next={nextBox} /> : null}
                <SubscriptionMonthlyTracker detail={detail.data} />
              </div>
              <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
                <section className="flex flex-col gap-3.5 rounded-[20px] border border-[#E6DCCB] bg-white p-[22px]">
                  <h2 className="m-0 text-lg font-semibold">{t("subs.detail.billing")}</h2>
                  <dl className="m-0 flex flex-col gap-2.5 text-sm">
                    <div className="flex justify-between"><dt className="text-[#6E5A50]">{t("subs.planPrice")}</dt><dd className="m-0 font-semibold">{detail.data.currencyCode} {detail.data.amount}</dd></div>
                    <div className="flex justify-between"><dt className="text-[#6E5A50]">{t("orders.shipping")}</dt><dd className="m-0 font-semibold">{detail.data.shippingMode === "EXTRA_FIXED" ? formatMoney(detail.data.shippingAmount ?? "", detail.data.currencyCode) : t("subs.included")}</dd></div>
                    <div className="h-px bg-[#EDE4D6]" />
                    <div className="flex justify-between text-base"><dt className="font-semibold">{t("subs.detail.monthlyTotal")}</dt><dd className="m-0 font-semibold">{price?.available ? formatMoney(price.totalAmount, detail.data.currencyCode) : "—"}</dd></div>
                  </dl>
                  {detail.data.paymentMethod || detail.data.actions.canReplacePaymentMethod ? (
                    <SubscriptionPaymentMethodSection
                      embedded
                      subscriptionId={id}
                      zoneCode={zoneCode}
                      paymentMethod={detail.data.paymentMethod}
                      canReplace={detail.data.actions.canReplacePaymentMethod}
                      consent={activeConsent ? { version: activeConsent.version, text: activeConsent.text, textHash: activeConsent.textHash } : null}
                      returnPath={localizeHref(pathname, pathname)}
                      nextChargeLabel={
                        nextCharge
                          ? t("subs.detail.nextCharge", {
                              date: formatMarketDate(nextCharge, dateTag, timeZone, { day: "numeric", month: "short", year: "numeric" }),
                            })
                          : null
                      }
                      onSaved={refresh}
                    />
                  ) : null}
                </section>
                {/* U28: where the boxes go (name, full address, mobile); while the plan runs the
                    customer can send later boxes to another saved address in the market's country. */}
                <SubscriptionDeliveryAddressSection
                  subscriptionId={id}
                  zoneCode={zoneCode}
                  canChange={detail.data.actions?.canChangeAddress === true}
                  nextBoxDate={nextBox?.billingDate ? shortDate(nextBox.billingDate) : null}
                  onChanged={refresh}
                  current={
                    address ? (
                      <address className="m-0 text-sm not-italic leading-relaxed break-words text-[#2B1D17]">
                        {address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" ") ? (
                          <span className="block font-semibold">{address.fullName || [address.firstName, address.lastName].filter(Boolean).join(" ")}</span>
                        ) : null}
                        <span className="block">{[address.address1, address.address2].filter(Boolean).join(", ")}</span>
                        <span className="block">{[address.city, address.province, address.postalCode].filter(Boolean).join(", ")}</span>
                        {address.country ? <span className="block">{address.country}</span> : null}
                        {address.phoneE164 ? <bdi className="mt-1 block text-[#6E5A50]">{address.phoneE164}</bdi> : null}
                      </address>
                    ) : (
                      <p className="m-0 text-sm text-[#5A463C]">{t("subs.address.none")}</p>
                    )
                  }
                />
                {detail.data.paymentRecovery && detail.data.paymentRecovery.status !== "NONE" ? (
                  <SubscriptionPaymentRecoverySection
                    recovery={detail.data.paymentRecovery}
                    actions={detail.data.actions}
                    formatDate={shortDate}
                    onAuthenticate={authenticateRenewal}
                    onRetry={async () => {
                      const next = await retrySubscriptionPayment(id, zoneCode);
                      queryClient.setQueryData(subscriptionKeys.detail(id, zoneCode), next);
                      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
                      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.detail(id, zoneCode) });
                    }}
                    onRefresh={refresh}
                  />
                ) : null}
                {showSubscriptionManagement(detail.data) ? (
                  <SubscriptionManageSection
                    actions={detail.data.actions}
                    status={detail.data.status}
                    pausedAt={detail.data.pausedAt}
                    pauseUntil={detail.data.pauseUntil}
                    nextBillingAt={detail.data.nextBillingAt}
                    nextChargeAt={nextCharge}
                    renewalChargePending={detail.data.renewalChargePending}
                    cancellationNotice={cancellationNotice}
                    busy={busy}
                    onPause={(months) => runManagement(() => pauseSubscription(id, zoneCode, months ? { months } : {}))}
                    onResume={() => runManagement(() => resumeSubscription(id, zoneCode))}
                    onSkip={(idempotencyKey, cycleNumber) =>
                      runManagement(() => skipSubscriptionMonth(id, zoneCode, idempotencyKey, cycleNumber ?? undefined))
                    }
                    onMoveDate={(days) => runManagement(() => moveSubscriptionChargeDate(id, zoneCode, days))}
                    onCancel={(answer) => runManagement(async () => {
                      await cancelSubscription(id, zoneCode, answer);
                      if (detail.data?.planCode) sessionStorage.removeItem(`sa-sub-agreement:${detail.data.planCode}`);
                    })}
                  />
                ) : null}
                {detail.data.events && detail.data.events.length > 0 ? (
                  <section aria-labelledby="subscription-history" className="flex flex-col gap-2">
                    <h2 id="subscription-history" className="m-0 text-sm font-semibold">{t("subs.event.title")}</h2>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[13px] text-[#6E5A50]">
                      {detail.data.events.map((event) => (
                        <li key={event.id} className="flex flex-col">
                          <span>
                            <span className="font-semibold text-[#2B1D17]">{subscriptionEventLabel(event.eventType, t)}</span>
                            {" · "}
                            <time dateTime={event.createdAt}>{shortDate(event.createdAt)}</time>
                          </span>
                          {/* Free text the actor typed, shown as written. */}
                          {event.reason ? <span className="break-words">{event.reason}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </aside>
            </div>
          </>
        ) : null}

        {detail.data && actions?.canEditQueue && detail.data.selectionMode !== "SURPRISE" ? (
          <div className={accountPanel}>
            <div className={`${accountPanelBody} flex flex-col gap-3`}>
              <h2 className="m-0 text-[1rem] font-semibold">{t("subs.detail.editQueue")}</h2>
              {lockedThrough > 0 ? (
                <p className="m-0 text-sm text-[#6E5A50]">{t("subs.detail.lockedThrough", { month: lockedThrough })}</p>
              ) : null}
              {queue.isError ? (
                <SubscriptionErrorNotice error={queue.error} fallback={t("subs.detail.queueLoadFailed")} onRetry={() => void queue.refetch()} />
              ) : null}
              {products.isError ? (
                <SubscriptionErrorNotice error={products.error} fallback={t("subs.club.fragrancesFailed")} onRetry={() => void products.refetch()} />
              ) : null}
              {settings.status === "error" ? (
                <SubscriptionErrorNotice error={settings.error} fallback={t("subs.gate.failed")} onRetry={settings.retry} />
              ) : null}
              {queueLimit != null
                ? (products.data ?? []).map((item) => (
                    <button
                      key={item.variantId}
                      type="button"
                      className="h-11 text-start break-words underline"
                      onClick={() => {
                        try {
                          setDraft(selectVariant(detail.data!.selectionMode, selected, item.variantId, allowed, queueLimit));
                        } catch (err) {
                          setError(getUserFacingErrorMessage(err, t("subs.detail.cannotAdd")));
                        }
                      }}
                    >
                      {t("subs.detail.add", { name: item.name })}
                    </button>
                  ))
                : null}
              <ol className="list-decimal ps-5">
                {selected.map((variantId, index) => {
                  const locked = queueRowLocked(index, lockedThrough);
                  return (
                    <li key={variantId} className="mt-2 break-words">
                      {products.data?.find((item) => item.variantId === variantId)?.name ??
                        queueRows(queue.data ?? detail.data?.queue).find((row) => row.variantId === variantId)?.name ??
                        queueRows(queue.data ?? detail.data?.queue).find((row) => row.variantId === variantId)?.sku ??
                        variantId}
                      {locked ? (
                        <span className="ms-2 text-sm text-[#6E5A50]">{t("subs.detail.locked")}</span>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="ms-2 h-11 underline disabled:opacity-50"
                            disabled={queueRowLocked(index - 1, lockedThrough) || index === 0}
                            onClick={() => setDraft(moveVariant(selected, index, -1, lockedThrough))}
                          >
                            {t("subs.detail.up")}
                          </button>
                          <button type="button" className="ms-2 h-11 underline" onClick={() => setDraft(moveVariant(selected, index, 1, lockedThrough))}>
                            {t("subs.detail.down")}
                          </button>
                          <button type="button" className="ms-2 h-11 underline" onClick={() => setDraft(removeVariant(selected, variantId, lockedThrough))}>
                            {t("account.remove")}
                          </button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ol>
              <button type="button" className="h-11 w-fit underline" disabled={busy || queueLimit == null || draft == null} onClick={() => void saveQueue()}>
                {t("subs.detail.saveQueue")}
              </button>
            </div>
          </div>
        ) : null}

        {detail.data && actions?.canChangeMode ? (
          <div className="flex flex-wrap gap-2">
            {(["QUEUE", "SURPRISE"] as const)
              .filter((mode) => mode !== detail.data?.selectionMode)
              .filter((mode) => mode !== "SURPRISE" || isSubscriptionAudience(detail.data?.audience))
              .map((mode) => (
                <button key={mode} type="button" className="h-11 rounded-full border px-4" disabled={busy} onClick={() => void switchMode(mode)}>
                  {t("subs.detail.switchTo", { mode: modeLabel(mode, t) })}
                </button>
              ))}
          </div>
        ) : null}

        {error ? <p role="alert">{error}</p> : null}
        {failure ? <SubscriptionErrorNotice error={failure.err} fallback={failure.fallback} /> : null}
      </div>
    </AccountPageShell>
  );
}

function MonthHero({ month, next }: { month: SubscriptionMonthRow; next?: SubscriptionMonthRow | null }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const paid = month.payment === "PAID" || month.delivery === "SHIPPED" || month.delivery === "DELIVERED";
  const processing = month.payment === "PROCESSING" || month.delivery === "PROCESSING" || month.delivery === "ORDER_PENDING";
  const shipped = month.delivery === "SHIPPED" || month.delivery === "DELIVERED";
  const delivered = month.delivery === "DELIVERED";
  const steps = [
    { label: t("subs.step.paid"), on: paid },
    { label: t("subs.step.processing"), on: processing || shipped },
    { label: t("subs.step.shipped"), on: shipped },
    { label: t("subs.step.delivered"), on: delivered },
  ];
  const when = month.billingDate
    ? formatMarketDate(month.billingDate, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, {
        month: "short",
        year: "numeric",
      }).toUpperCase()
    : null;
  return (
    <section className="flex flex-wrap gap-6 rounded-[20px] border border-[#E6DCCB] bg-white p-6">
      {/* The product photo sits on white (its own background), framed by a hairline, not a beige panel. */}
      <div className="relative flex h-60 w-[220px] items-center justify-center overflow-hidden rounded-2xl border border-[#EFE6D8] bg-white">
        <span className="absolute top-3 start-3 rounded-full border border-[#E6DCCB] bg-white px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-[#2B1D17]">{month.label}</span>
        {month.imageUrl ? <MediaImage src={month.imageUrl} alt="" width={480} height={480} className="h-full w-full object-contain p-6" /> : <BottleMark large />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <span className="text-xs font-medium tracking-[0.08em] text-[#6E5A50]">{month.orderId ? t("subs.detail.latestShipment") : t("subs.detail.nextFragrance")}{when ? ` · ${when}` : ""}</span>
        <h2 className="m-0 text-[1.7rem] font-semibold">{month.fragrance ?? t("subs.detail.noFragrance")}</h2>
        {/* U100: the steps below already say paid / processing / shipped / delivered; a chip is only
            for what they can't (a failed or skipped payment, an order under review), plus the order number. */}
        <div className="flex flex-wrap gap-2">
          {EXCEPTION_PAYMENTS.has(month.payment) ? (
            <span className="rounded-full bg-[#FBE9E4] px-3 py-1 text-[13px] font-medium text-[#8E2F1F]">{t(TRACKER_PAYMENT_LABEL[month.payment])}</span>
          ) : null}
          {month.delivery === "MANUAL_REVIEW" ? (
            <span className="rounded-full bg-[#F6E7D4] px-3 py-1 text-[13px] font-medium text-[#7A4B0B]">{t(TRACKER_DELIVERY_LABEL[month.delivery])}</span>
          ) : null}
          {month.orderNumber ? (
            <span className="rounded-full bg-[#F3EEE6] px-3 py-1 text-[13px] font-medium text-[#5A463C]">
              {t("account.orderLabel")} <bdi>{month.orderNumber}</bdi>
            </span>
          ) : null}
        </div>
        {/* U99/U101: four equal columns that always fit the card (no line running off the edge), a
            drawn check mark, and the current step marked for screen readers. Logical sides for RTL. */}
        <ol className="m-0 grid max-w-[460px] list-none grid-cols-4 p-0 text-[12px]">
          {steps.map((step, index) => {
            const current = step.on && !steps[index + 1]?.on;
            return (
              <li key={step.label} aria-current={current ? "step" : undefined} className="relative flex min-w-0 flex-col items-center gap-1.5 text-center">
                {/* From this circle's edge to the next one's (each label sits centred under its circle). */}
                {index < steps.length - 1 ? (
                  <span aria-hidden="true" className={`absolute top-2.5 start-[calc(50%+14px)] end-[calc(-50%+14px)] h-px ${steps[index + 1]!.on ? "bg-[#8E4636]" : "bg-[#E6DCCB]"}`} />
                ) : null}
                <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded-full border ${step.on ? "border-[#8E4636] bg-[#8E4636] text-white" : "border-[#D9CBB6] bg-white"}`}>
                  {step.on ? (
                    <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2.5 6.2 5 8.5l4.5-5" />
                    </svg>
                  ) : null}
                </span>
                <span className={`max-w-full px-0.5 leading-tight [overflow-wrap:normal] ${step.on ? "font-medium text-[#8E4636]" : "text-[#6E5A50]"}`}>{step.label}</span>
              </li>
            );
          })}
        </ol>
        {month.trackingNumber ? (
          <p className="m-0 text-[13px] text-[#5A463C]">
            {t("subs.detail.trackingNumber")} <bdi className="font-semibold break-all">{month.trackingNumber}</bdi>
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {month.trackingUrl || month.trackHref ? (
            month.trackingUrl ? (
              <a href={month.trackingUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 w-fit items-center rounded-full bg-[#8E4636] px-5 text-sm font-semibold text-white no-underline">
                {t("track.trackOrder")}
              </a>
            ) : (
              <LocaleLink href={month.trackHref as string} className="inline-flex h-11 w-fit items-center rounded-full bg-[#8E4636] px-5 text-sm font-semibold text-white no-underline">
                {t("track.trackOrder")}
              </LocaleLink>
            )
          ) : null}
          {month.orderId ? (
            <LocaleLink href={`/account/orders/${month.orderId}`} className="inline-flex h-11 w-fit items-center rounded-full border border-[#C9B49C] bg-white px-5 text-sm font-semibold text-[#2B1D17] no-underline">
              {t("subs.detail.viewOrder")}
            </LocaleLink>
          ) : null}
        </div>
        {next && next !== month && next.billingDate ? (
          <p className="m-0 border-t border-[#F0E8DC] pt-3 text-[13px] text-[#5A463C]">
            {t("subs.detail.nextBox", {
              date: formatMarketDate(next.billingDate, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, { day: "numeric", month: "short", year: "numeric" }),
              fragrance: next.fragrance ?? t("subs.detail.noFragrance"),
            })}
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** Payment states the four delivery steps can't show; they get their own chip. */
const EXCEPTION_PAYMENTS = new Set<keyof typeof TRACKER_PAYMENT_LABEL>([
  "FAILED",
  "ACTION_REQUIRED",
  "RECONCILIATION_REQUIRED",
  "SKIPPED",
  "PAUSED",
]);

function BottleMark({ large = false }: { large?: boolean }) {
  const size = large ? 120 : 28;
  return (
    <svg width={size} height={size} viewBox="0 0 120 160" aria-hidden="true">
      <rect x="47" y="10" width="26" height="24" rx="4" fill="#C9A46A" />
      <rect x="53" y="34" width="14" height="10" fill="#A9814B" />
      <rect x="24" y="44" width="72" height="104" rx="16" fill="#8E4636" />
      <rect x="42" y="84" width="36" height="30" rx="3" fill="#F8F4EC" />
    </svg>
  );
}

function Summary({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <article className="flex min-h-[118px] flex-col gap-1.5 rounded-[18px] border border-[#E6DCCB] bg-white px-[18px] py-4">
      <span className="text-[11px] font-bold tracking-[0.08em] text-[#6E5A50]">{label}</span>
      <strong className="text-[22px] font-semibold tracking-[-0.01em]">{value}</strong>
      <span className="text-[13px] text-[#6E5A50]">{hint}</span>
    </article>
  );
}
