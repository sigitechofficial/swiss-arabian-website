"use client";

import type { MessageKey } from "@/lib/i18n/messages";
import { toastSuccess, useFailureToast } from "@/components/ui/Toaster";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { accountPageHeading, accountPrimaryCta, orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import { boxRefunded, boxStatus, boxSteps, boxStillComing, monthNameOf, monthsFromAgreement, TRACKER_PAYMENT_LABEL, withBoxLabels, type SubscriptionMonthRow } from "../utils/subscriptionMonthlyTracker";
import { FragranceChoiceSheet } from "./FragranceChoiceSheet";
import { FragrancePicksSheet } from "./FragrancePicksSheet";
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
  completeRenewalAuthentication,
  getMySubscription,
  getPaymentMethodAgreement,
  getSubscriptionConsent,
  getSubscriptionQueue,
  pauseSubscription,
  resumeSubscription,
  retrySubscriptionPayment,
  skipSubscriptionMonth,
  startRenewalAuthentication,
} from "../api/subscription.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSubscriptionMarket, useSubscriptionSettings } from "../hooks/useSubscriptionContext";
import type { SubscriptionDetail } from "../types/subscription.types";
import { authenticateRenewalPayment } from "../utils/renewalAuthentication";
import { clearGatewayReturn, gatewayReturnUrl, goToGatewayPage, readGatewayReturn } from "../utils/gatewayPage";
import { subscriptionCheckoutPath } from "../utils/subscriptionCheckout";
import { managementErrorMessage, showSubscriptionManagement } from "../utils/subscriptionManagement";
import {
  activeRegistrationConsent,
  audienceLabel,
  isSubscriptionAudience,
  modeLabel,
  queueRows,
  statusLabel,
  subscriptionPriceLines,
} from "../utils/subscriptionRules";
import { renewalNotice } from "../utils/subscriptionWording";
import { MediaImage } from "@/components/ui/MediaImage";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatMarketDate } from "@/lib/format/marketDate";
import { formatMoney } from "@/lib/format/money";
import { tileGround } from "@/styles/productCard";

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
  // A new card is authorised under the customer's own subscription agreement (its card
  // authorisation section covers a replacement card), exactly as they accepted it.
  const cardAgreement = useApiQuery(
    subscriptionKeys.cardAgreement(id, zoneCode),
    () => getPaymentMethodAgreement(id, zoneCode),
    { enabled: actions?.canReplacePaymentMethod === true },
  );
  // The market's cancellation wording (decision 7), shown in the cancel step when published.
  const cancellation = useApiQuery(
    subscriptionKeys.consent(zoneCode, brandCode, "CANCELLATION", detail.data?.planCode ?? ""),
    () => getSubscriptionConsent(zoneCode, "CANCELLATION", detail.data?.planCode ?? null),
    { enabled: actions?.canCancel === true },
  );
  const cancellationNotice = cancellation.isSuccess ? activeRegistrationConsent(cancellation.data) : null;
  // The editable queue and how far it is locked (charged, paid or skipped months).
  const queue = useApiQuery(subscriptionKeys.queue(id, zoneCode), () => getSubscriptionQueue(id, zoneCode), {
    enabled: actions?.canEditQueue === true,
  });
  const addresses = useApiQuery(customerAccountKeys.addresses(), listCustomerAddresses);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [picksOpen, setPicksOpen] = useState(false);
  // The renewal waits for the customer's bank check: nothing is charged or sent until they confirm.
  const awaitingBankCheck = detail.data?.renewal?.heldReason === "PAYMENT_ACTION_REQUIRED";
  // The month the open payment is for, in the market's time zone ("January").
  const recoveryCycle = detail.data?.billingCycles?.find(
    (cycle) => cycle.cycleNumber === detail.data?.paymentRecovery?.cycleNumber,
  );
  const recoveryMonth = recoveryCycle?.periodStart ? monthNameOf(recoveryCycle.periodStart, locale, timeZone) : null;
  const [error, setError] = useState<string | null>(null);
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error, { inline: true });
  const [busy, setBusy] = useState(false);

  const lockedThrough = queue.data?.lockedThroughCycle ?? 0;
  const savedQueue = queueRows(queue.data ?? detail.data?.queue);
  const address = addresses.data?.find((item) => item.id === detail.data?.customerAddressId);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.detail(id, zoneCode) });
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.queue(id, zoneCode) });
    await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
  }

  async function authenticateRenewal() {
    const result = await authenticateRenewalPayment({
      start: () => startRenewalAuthentication(id, zoneCode, gatewayReturnUrl("authentication")),
      complete: () => completeRenewalAuthentication(id, zoneCode),
      loadStripe: (publishableKey) => getStripe(publishableKey),
      goToGatewayPage: (redirectUrl) => goToGatewayPage(redirectUrl),
    });
    if (result.kind === "completed") {
      queryClient.setQueryData<SubscriptionDetail>(subscriptionKeys.detail(id, zoneCode), result.detail);
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
    }
    return result;
  }

  // D170: back from the gateway's own bank-check page: the backend reads the payment from the
  // gateway (the browser's return is never the result) and the page shows where it stands.
  const bankCheckReturn = useRef(false);
  useEffect(() => {
    if (bankCheckReturn.current || !zoneCode) return;
    if (readGatewayReturn(window.location.search)?.kind !== "authentication") return;
    bankCheckReturn.current = true;
    clearGatewayReturn();
    void completeRenewalAuthentication(id, zoneCode)
      .then(async (updated) => {
        queryClient.setQueryData<SubscriptionDetail>(subscriptionKeys.detail(id, zoneCode), updated);
        await queryClient.invalidateQueries({ queryKey: subscriptionKeys.mine(zoneCode) });
      })
      .catch((err: unknown) => setError(managementErrorMessage(err, t)));
  }, [id, zoneCode, queryClient, t]);

  /** U115: a self-service action; on success a toast says what happened (the page also changes). */
  async function runManagement(action: () => Promise<unknown>, success: MessageKey) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await refresh();
      toastSuccess(t(success));
    } catch (err) {
      setError(managementErrorMessage(err, t));
      throw err;
    } finally {
      setBusy(false);
    }
  }

  // Finding 8: boxes after an open-ended pause have no month name yet: "Box 6".
  const months = detail.data ? withBoxLabels(monthsFromAgreement(detail.data, locale, timeZone), t) : [];
  // U132: the months a new Pick my own list fills, from the next box to the end of the year, and
  // the fragrances months that can't change already used (their month's name).
  const lockedCycles = (detail.data?.billingCycles ?? []).filter((cycle) => cycle.status !== "PENDING");
  const choiceMonths = months.filter((row) => row.payment === "UPCOMING").map((row) => row.label);
  // Finding 7: a box whose order was cancelled sent nothing, so its fragrance can be picked again.
  // A renewed plan starts a new list each year: only this year's boxes count as sent.
  const firstCycle = detail.data?.planYear?.firstCycle ?? 1;
  const lockedMonths = Math.max(0, lockedThrough - firstCycle + 1);
  const sentFragrances = lockedCycles.flatMap((cycle) =>
    cycle.variantId && cycle.cycleNumber >= firstCycle && cycle.periodStart && !cycle.boxCancelled ? [{ variantId: cycle.variantId, month: monthNameOf(cycle.periodStart, locale, timeZone) }] : [],
  );
  // U137: the plan months in order (paused billing days aren't months).
  const planRows = months.filter((row) => row.payment !== "PAUSED");
  // A skipped month sends nothing and takes no place in the list: its fragrance goes in the next
  // box. List position N is the Nth month that sends a box, so skipped months get no position.
  // A box whose order was cancelled sent nothing either (finding 7).
  const boxRows = planRows.filter((row) => row.payment !== "SKIPPED" && !row.boxCancelled);
  const positionMonths = boxRows.map((row) => row.label);
  // Positions that can't change: one for each locked month (charged or paid) that used a fragrance.
  const lockedPositions = planRows
    .slice(0, lockedMonths)
    .filter((row) => row.payment !== "SKIPPED" && !row.boxCancelled).length;
  // A refunded box says so, as its month does, not "Paid".
  const lockedBoxes = boxRows.slice(0, lockedPositions).map((row) => ({
    month: row.label,
    name: row.fragrance,
    imageUrl: row.imageUrl,
    status: (boxRefunded(row) ? boxStatus(row, t)?.label : null) ?? t(TRACKER_PAYMENT_LABEL[row.payment]),
  }));
  // Picks for the months left: list positions after the locked ones, out of the months still to come.
  // From year 2 on the list holds only the picks to come, so the server says how many are sent boxes.
  const lockedItems = queue.data?.lockedItems ?? lockedPositions;
  const ownPicks = Math.max(0, savedQueue.length - lockedItems);
  // Every month of the year shown is used and the list is already next year's: nothing to pick here yet.
  const listIsNextYears = (queue.data?.planYear?.number ?? 1) > (detail.data?.planYear?.number ?? 1);
  // U137: the shipment card only while a box is on its way (ordered, not yet delivered); the plan
  // below keeps every month's status and Track order.
  const onItsWay = [...months].reverse().find((row) => boxStillComing(row)) ?? null;
  const price = detail.data ? subscriptionPriceLines(detail.data, t) : null;
  // J9 (2026-12-01): the next payment as it will be charged (a discount code's boxes cost less);
  // the monthly total when the server gives none.
  const nextAmountLabel = detail.data?.nextCharge?.amount
    ? formatMoney(detail.data.nextCharge.amount, detail.data.currencyCode)
    : price?.available
      ? formatMoney(price.totalAmount, detail.data!.currencyCode)
      : "";
  const discount = detail.data?.discount ?? null;
  // A paid month whose box was fully refunded is not a paid one: the money is back.
  const completed = months.filter((row) => row.payment === "PAID" && !boxRefunded(row)).length;
  // Paused billing days are not plan months.
  const planMonths = planRows.length;
  const nextBox = months.find((row) => row.payment === "UPCOMING" && row.billingDate) ?? null;
  const dateTag = locale === "en" ? "en-GB" : intlLocale(locale);
  const longTag = locale === "en" ? "en-AE" : intlLocale(locale);
  const shortDate = (iso: string) => formatMarketDate(iso, dateTag, timeZone, { day: "numeric", month: "short", year: "numeric" });
  const renewal = detail.data ? renewalNotice(detail.data.renewal, t, shortDate) : null;
  // F79: a renewal on hold (not the bank check, which has its own wording) or being retried.
  const heldRenewal = detail.data?.renewal?.state === "HELD" && !awaitingBankCheck;
  const retryAt = detail.data?.renewal?.state === "RETRYING" ? (detail.data.renewal.nextAttemptAt ?? null) : null;
  // While paused the stored billing day is not a charge date: show the first charge after the pause.
  const nextCharge = detail.data
    ? (detail.data.nextChargeAt ?? (detail.data.status === "ACTIVE" ? detail.data.nextBillingAt : null))
    : null;
  // D49: month 1 paid without a card: the next box goes out if a card is added by its date.
  const cardNeededBy =
    detail.data?.renewal?.heldReason === "NO_SAVED_CARD" && nextCharge ? nextCharge : null;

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
                    <h1 className={`${accountPageHeading} in-[[data-brand=sapil]]:text-display in-[[data-brand=sapil]]:font-semibold in-[[data-brand=sapil]]:tracking-[-0.01em]`}>
                      {detail.data.planName?.trim() ||
                        (detail.data.audience === "WOMEN"
                          ? t("subs.detail.titleWomen")
                          : detail.data.audience === "MEN"
                            ? t("subs.detail.titleMen")
                            : t("subs.detail.title"))}
                    </h1>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label font-medium ${subscriptionStatusTone(detail.data.status).chip} ${subscriptionStatusTone(detail.data.status).text}`}>
                      <span className={`size-2 rounded-full ${subscriptionStatusTone(detail.data.status).dot}`} />
                      {statusLabel(detail.data.status, t)}
                    </span>
                  </div>
                  <p className="m-0 text-body text-[#6E5A50]">
                    {detail.data.audience ? `${audienceLabel(detail.data.audience, t)} · ` : ""}{modeLabel(detail.data.selectionMode, t)}
                  </p>
                </div>
              </div>
            </div>
            <section aria-label={t("subs.detail.summary")} className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
              {detail.data.status === "CANCELLED" ? (
                // A cancelled plan has no next box at all: say when it ended and that nothing more is charged.
                <Summary
                  label={t("subs.detail.cancelledOnCaps")}
                  value={detail.data.cancelledAt ? shortDate(detail.data.cancelledAt) : t("subs.status.cancelled")}
                  hint={t("subs.detail.noFurtherPayments")}
                />
              ) : (
                // U137: one tile for the next box: when, which fragrance, and what is charged then.
                <Summary
                  label={t("subs.detail.nextBoxCaps")}
                  value={
                    cardNeededBy
                      ? shortDate(cardNeededBy)
                      : heldRenewal
                      ? t("subs.detail.onHold")
                      : retryAt
                        ? shortDate(retryAt)
                        : nextCharge
                          ? shortDate(nextCharge)
                          : t("subs.detail.notScheduled")
                  }
                  hint={
                    // F79: a renewal on hold or being retried is not "charged on" a date gone by.
                    cardNeededBy
                      ? t("subs.detail.cardNeededHint", { date: shortDate(cardNeededBy) })
                      : heldRenewal
                      ? t("subs.detail.onHoldHint")
                      : retryAt
                        ? t("subs.detail.retryHint")
                        : nextCharge
                      ? detail.data.status === "PAUSED"
                        ? t("subs.note.resumesCharge", {
                            date: formatMarketDate(nextCharge, longTag, timeZone, { year: "numeric", month: "long", day: "numeric" }),
                          })
                        : awaitingBankCheck
                          ? t("subs.note.awaitingBankCheck")
                          : nextBox?.fragrance
                            ? t("subs.detail.nextBoxHint", {
                                fragrance: nextBox.fragrance,
                                amount: nextAmountLabel,
                              })
                            : t("subs.note.chargeAmount", { amount: nextAmountLabel })
                      : detail.data.status === "PENDING_ACTIVATION"
                        ? t("subs.detail.noPayment")
                        : detail.data.status === "PAUSED"
                          ? // Finding 8: a pause with no end has no next date until it is resumed.
                            t("subs.detail.pausedNoDateHint")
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
                hint={
                  detail.data.status === "CANCELLED"
                    ? t("subs.detail.endedOnCancel")
                    : (detail.data.planYear?.number ?? 1) > 1
                      ? // F74: a renewed plan counts the months of its current year.
                        t("subs.detail.progressHintYear", { year: detail.data.planYear!.number })
                      : t("subs.detail.progressHint")
                }
              />
              {/* U137: the header already names the way (Pick my own · Men); the tile says where the
                  choice stands and holds the two changes. */}
              <Summary
                label={t("subs.detail.choiceCaps")}
                value={
                  detail.data.selectionMode === "QUEUE"
                    ? // A cancelled plan has no months left to choose: a count would read "4 of 0".
                      detail.data.status === "CANCELLED" || listIsNextYears
                      ? t("subs.mode.queue")
                      : t("subs.detail.picksValue", { chosen: ownPicks, total: Math.max(0, planMonths - lockedMonths) })
                    : t("subs.detail.surpriseValue")
                }
                hint={
                  detail.data.selectionMode === "QUEUE"
                    ? t(detail.data.status === "CANCELLED" ? "subs.detail.picksEnded" : "subs.detail.picksHint")
                    : isSubscriptionAudience(detail.data.audience)
                      ? t("subs.detail.surpriseHint")
                      : // An older agreement saved without an audience: no Surprise year can be pinned to it.
                        audienceLabel(null, t)
                }
                action={
                  actions?.canEditQueue || actions?.canChangeMode ? (
                    <span className="flex flex-col items-start gap-1.5">
                      {actions?.canEditQueue && detail.data.selectionMode === "QUEUE" && queue.isSuccess && !listIsNextYears ? (
                        // Once the list and its locked months are loaded (they decide what can move).
                        <button
                          type="button"
                          className="cursor-pointer border-0 bg-transparent p-0 text-label font-semibold text-[#8E4636] underline underline-offset-2"
                          onClick={() => setPicksOpen(true)}
                        >
                          {t("subs.picks.title")}
                        </button>
                      ) : null}
                      {actions?.canChangeMode ? (
                        // U132: one clear entry point that explains the change before making it.
                        <button
                          type="button"
                          className="cursor-pointer border-0 bg-transparent p-0 text-label font-semibold text-[#8E4636] underline underline-offset-2"
                          onClick={() => setChoiceOpen(true)}
                        >
                          {t("subs.choice.change")}
                        </button>
                      ) : null}
                    </span>
                  ) : null
                }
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
            {/* The retry date is in the Next box tile; a hold still says why here, with its action. */}
            {renewal && !retryAt ? (
              <p className={`${orderNotice} ${renewal.tone === "warning" ? orderNoticeTone.error : orderNoticeTone.info}`} role="status">
                {renewal.text}
              </p>
            ) : null}
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-6">
                {onItsWay ? <MonthHero month={onItsWay} /> : null}
                <SubscriptionMonthlyTracker detail={detail.data} />
              </div>
              <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
                <section className="flex flex-col gap-3.5 rounded-[20px] border border-[#E6DCCB] bg-white p-[22px]">
                  <h2 className="m-0 text-lg font-semibold">{t("subs.detail.billing")}</h2>
                  <dl className="m-0 flex flex-col gap-2.5 text-sm">
                    <div className="flex justify-between"><dt className="text-[#6E5A50]">{t("subs.planPrice")}</dt><dd className="m-0 font-semibold">{formatMoney(detail.data.amount, detail.data.currencyCode)}</dd></div>
                    <div className="flex justify-between"><dt className="text-[#6E5A50]">{t("orders.shipping")}</dt><dd className="m-0 font-semibold">{detail.data.shippingMode === "EXTRA_FIXED" ? formatMoney(detail.data.shippingAmount ?? "", detail.data.currencyCode) : t("subs.included")}</dd></div>
                    <div className="h-px bg-[#EDE4D6]" />
                    <div className="flex justify-between text-base"><dt className="font-semibold">{t("subs.detail.monthlyTotal")}</dt><dd className="m-0 font-semibold">{price?.available ? formatMoney(price.totalAmount, detail.data.currencyCode) : "—"}</dd></div>
                    {/* N6: a new price scheduled with notice, so the customer sees it before it is charged. */}
                    {detail.data.upcomingPrice ? (
                      <p className="m-0 rounded-xl bg-section-soft px-3 py-2 text-label leading-5 text-sa-secondary" data-subscription-upcoming-price="">
                        {t("subs.detail.upcomingPrice", {
                          date: shortDate(detail.data.upcomingPrice.effectiveAt),
                          amount: formatMoney(detail.data.upcomingPrice.monthlyTotal, detail.data.currencyCode),
                        })}
                      </p>
                    ) : null}
                    {discount ? (
                      <>
                        <div className="flex justify-between gap-3" data-subscription-discount="">
                          <dt className="text-[#6E5A50]">{t("subs.discount.line", { code: discount.code })}</dt>
                          <dd className="m-0 text-end font-semibold">
                            {discount.discountType === "PERCENTAGE"
                              ? t("subs.detail.discountPercent", { value: Number(discount.discountValue) })
                              : t("subs.detail.discountAmount", { amount: formatMoney(discount.discountValue, detail.data.currencyCode) })}
                            <span className="block text-xs font-normal text-[#6E5A50]">
                              {discount.boxesLeft > 0
                                ? t("subs.detail.discountBoxesLeft", { count: discount.boxesLeft, total: discount.boxCount })
                                : t("subs.detail.discountUsed")}
                            </span>
                          </dd>
                        </div>
                        {discount.boxesLeft > 0 && nextAmountLabel ? (
                          <div className="flex justify-between"><dt className="text-[#6E5A50]">{t("subs.detail.nextPayment")}</dt><dd className="m-0 font-semibold">{nextAmountLabel}</dd></div>
                        ) : null}
                      </>
                    ) : null}
                  </dl>
                  {detail.data.paymentMethod || detail.data.actions.canReplacePaymentMethod ? (
                    <SubscriptionPaymentMethodSection
                      embedded
                      subscriptionId={id}
                      zoneCode={zoneCode}
                      paymentMethod={detail.data.paymentMethod}
                      canReplace={detail.data.actions.canReplacePaymentMethod}
                      agreement={cardAgreement.data ?? null}
                      returnPath={localizeHref(pathname, pathname)}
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
                    monthLabel={recoveryMonth}
                    amountLabel={nextAmountLabel || null}
                    paused={detail.data.status === "PAUSED"}
                    cancelled={detail.data.status === "CANCELLED"}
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
                    onPause={(months) => runManagement(() => pauseSubscription(id, zoneCode, months ? { months } : {}), "subs.toast.paused")}
                    onResume={() => runManagement(() => resumeSubscription(id, zoneCode), "subs.toast.resumed")}
                    onSkip={(idempotencyKey, cycleNumber) =>
                      runManagement(() => skipSubscriptionMonth(id, zoneCode, idempotencyKey, cycleNumber ?? undefined), "subs.toast.skipped")
                    }
                    // Change payment date is hidden for now (product decision, 18 Dec 2026): without
                    // onMoveDate the Manage card shows neither the button nor a "contact us" line.
                    onCancel={(answer) => runManagement(async () => {
                      await cancelSubscription(id, zoneCode, answer);
                      if (detail.data?.planCode) sessionStorage.removeItem(`sa-sub-agreement:${detail.data.planCode}`);
                    }, "subs.toast.cancelled")}
                  />
                ) : null}
              </aside>
            </div>
          </>
        ) : null}

        {detail.data && actions?.canEditQueue && detail.data.selectionMode === "QUEUE" ? (
          <FragrancePicksSheet
            open={picksOpen}
            onClose={() => setPicksOpen(false)}
            subscriptionId={id}
            zoneCode={zoneCode}
            planCode={detail.data.planCode}
            audience={isSubscriptionAudience(detail.data.audience) ? detail.data.audience : null}
            queueLimit={queueLimit}
            lockedItems={lockedItems}
            saved={savedQueue}
            positionMonths={positionMonths}
            lockedBoxes={lockedBoxes}
            sent={sentFragrances}
            onSaved={refresh}
          />
        ) : null}

        {detail.data && actions?.canChangeMode ? (
          <FragranceChoiceSheet
            open={choiceOpen}
            onClose={() => setChoiceOpen(false)}
            subscriptionId={id}
            zoneCode={zoneCode}
            planCode={detail.data.planCode}
            current={detail.data.selectionMode}
            audience={isSubscriptionAudience(detail.data.audience) ? detail.data.audience : null}
            queueLimit={queueLimit}
            nextBoxDate={nextCharge ? formatMarketDate(nextCharge, dateTag, timeZone, { day: "numeric", month: "long", year: "numeric" }) : null}
            pickMonths={choiceMonths}
            sent={sentFragrances}
            onSaved={refresh}
          />
        ) : null}

        {error ? <p role="alert">{error}</p> : null}
      </div>
    </AccountPageShell>
  );
}

/** U137: the box on its way: its fragrance, order, steps and tracking. */
function MonthHero({ month }: { month: SubscriptionMonthRow }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  // The month's payment, then its order's own tracker steps in the order page's words (S2).
  const steps = boxSteps(month).map((step) => ({ label: t(step.key), on: step.on }));
  const when = month.billingDate
    ? formatMarketDate(month.billingDate, locale === "en" ? "en-GB" : intlLocale(locale), timeZone, {
        month: "short",
        year: "numeric",
      }).toUpperCase()
    : null;
  return (
    <section className="flex flex-wrap gap-6 rounded-[20px] border border-[#E6DCCB] bg-white p-6">
      {/* The product photo sits on white (its own background), framed by a hairline, not a beige panel. */}
      <div className={`${tileGround} relative flex h-60 w-[220px] max-[599px]:w-full items-center justify-center overflow-hidden rounded-2xl border border-[#EFE6D8] bg-white`}>
        <span className="absolute top-3 start-3 rounded-full border border-[#E6DCCB] bg-white px-2.5 py-1 text-caption font-semibold tracking-[0.04em] text-[#2B1D17]">{month.label}</span>
        {month.imageUrl ? <MediaImage src={month.imageUrl} alt="" width={480} height={480} className="h-full w-full object-contain p-6" /> : <BottleMark large />}
      </div>
      {/* Text beside the photo when there is room, below it on phones (never squeezed beside it). */}
      <div className="@container flex min-w-0 flex-[1_1_260px] flex-col gap-3">
        {/* The box's status in its order's words, as in its month chip and on its order page (J-UX3, S1). */}
        <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#6E5A50]">
          {boxStatus(month, t)?.label ?? t(TRACKER_PAYMENT_LABEL[month.payment])}
          {when ? ` · ${when}` : ""}
        </span>
        <h2 className="m-0 text-display-sm font-semibold">{month.fragrance ?? t("subs.detail.noFragrance")}</h2>
        {/* U100: the label above says the order's status and the steps below its progress; a chip is
            only for what they can't (a failed or skipped payment), plus the order number. */}
        <div className="flex flex-wrap gap-2">
          {EXCEPTION_PAYMENTS.has(month.payment) ? (
            <span className="rounded-full bg-[#FBE9E4] px-3 py-1 text-label font-medium text-[#8E2F1F]">{t(TRACKER_PAYMENT_LABEL[month.payment])}</span>
          ) : null}
          {month.orderNumber ? (
            <span className="rounded-full bg-[#F3EEE6] px-3 py-1 text-label font-medium text-[#5A463C]">
              {t("account.orderLabel")} <bdi>{month.orderNumber}</bdi>
            </span>
          ) : null}
        </div>
        {/* U99/U101: four equal columns when the card has room for them, a drawn check mark, and the
            current step marked for screen readers. Logical sides for RTL. J-UX5: in a narrow card
            (a phone) the four labels collided, so there the steps are a list down the card's start
            side, at full size; the card's own width decides, not the screen's. */}
        <ol data-testid="box-steps" className="m-0 grid max-w-[460px] list-none grid-cols-1 gap-2 p-0 text-caption @min-[24rem]:grid-cols-4 @min-[24rem]:gap-0">
          {steps.map((step, index) => {
            const current = step.on && !steps[index + 1]?.on;
            return (
              <li key={step.label} aria-current={current ? "step" : undefined} className="relative flex min-w-0 items-center gap-2.5 @min-[24rem]:flex-col @min-[24rem]:gap-1.5 @min-[24rem]:text-center">
                {/* From this circle's edge to the next one's: down the list in a narrow card, across
                    under the labels when the steps are columns. */}
                {index < steps.length - 1 ? (
                  <span aria-hidden="true" className={`absolute start-2.5 top-[calc(50%+12px)] h-[calc(100%-16px)] w-px @min-[24rem]:top-2.5 @min-[24rem]:start-[calc(50%+14px)] @min-[24rem]:end-[calc(-50%+14px)] @min-[24rem]:h-px @min-[24rem]:w-auto ${steps[index + 1]!.on ? "bg-[#8E4636]" : "bg-[#E6DCCB]"}`} />
                ) : null}
                <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${step.on ? "border-[#8E4636] bg-[#8E4636] text-white" : "border-[#D9CBB6] bg-white"}`}>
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
          <p className="m-0 text-label text-[#5A463C]">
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

function Summary({ label, value, hint, action }: { label: string; value: string; hint: string; action?: ReactNode }) {
  return (
    <article className="flex min-h-[118px] flex-col gap-1.5 rounded-[18px] border border-[#E6DCCB] bg-white px-[18px] py-4">
      <span className="text-caption font-bold tracking-[0.08em] text-[#6E5A50]">{label}</span>
      <strong className="text-title-lg font-semibold tracking-[-0.01em]">{value}</strong>
      <span className="text-label text-[#6E5A50]">{hint}</span>
      {action ? <span className="mt-auto pt-1">{action}</span> : null}
    </article>
  );
}
