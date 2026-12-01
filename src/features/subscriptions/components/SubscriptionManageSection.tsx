"use client";

import { Select } from "@/components/ui/select/Select";
import { useRef, useState } from "react";
import { useEmailLinkAnchor } from "../hooks/useEmailLinkAnchor";

import { accountPrimaryCta, orderCancelConfirm, orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import {
  SUBSCRIPTION_CANCEL_REASONS,
  type SubscriptionCancelReason,
  type SubscriptionManagementActions,
} from "../types/subscription.types";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { MessageKey } from "@/lib/i18n/messages";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** Message key: a renewal charge is already on its way. */
export const RENEWAL_CHARGE_PENDING_WARNING: MessageKey = "subs.manage.renewalPending";

/** Where "contact us" points when the market keeps an action for its team (same as the account help card). */
export const SUBSCRIPTION_CONTACT_HREF = "/faq#contact";

const CANCEL_REASON_LABEL: Record<SubscriptionCancelReason, MessageKey> = {
  TOO_EXPENSIVE: "subs.manage.cancelReason.TOO_EXPENSIVE",
  TOO_MANY: "subs.manage.cancelReason.TOO_MANY",
  NOT_USING: "subs.manage.cancelReason.NOT_USING",
  DID_NOT_LIKE_SCENTS: "subs.manage.cancelReason.DID_NOT_LIKE_SCENTS",
  MOVING: "subs.manage.cancelReason.MOVING",
  OTHER: "subs.manage.cancelReason.OTHER",
};

const DAY_MS = 24 * 60 * 60 * 1000;

const buttonClass = `${accountPrimaryCta} disabled:opacity-60`;
const choiceClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E6DCCB] px-3 py-2 text-[0.9rem] has-[:checked]:border-[#2B1D17] has-[:checked]:bg-[#FBF7F0]";

function newSkipKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `skip-${Date.now()}`;
}

type PendingAction = "pause" | "resume" | "skip" | "move" | "cancelReason" | "cancelOffer" | "cancel";

/** What the customer may say when cancelling (N3); both parts are optional. */
export type CancelAnswer = { reasonCode: SubscriptionCancelReason | null; reason: string | null };

type Props = {
  actions?: SubscriptionManagementActions | null;
  status: string;
  pausedAt?: string | null;
  /** N5: when a customer pause ends by itself. */
  pauseUntil?: string | null;
  /** The next charge, the base of the move-date choices. */
  nextBillingAt?: string | null;
  /** The next payment the customer would see (after a pause: the first one after it); named in the cancel step. */
  nextChargeAt?: string | null;
  renewalChargePending?: boolean;
  busy: boolean;
  onPause: (months: number | null) => Promise<void>;
  onResume: () => Promise<void>;
  onSkip: (idempotencyKey: string, cycleNumber: number | null) => Promise<void>;
  onMoveDate?: (days: number) => Promise<void>;
  onCancel: (answer: CancelAnswer) => Promise<void>;
  /** The market's published cancellation wording (decision 7), shown in the cancel step. */
  cancellationNotice?: { text: string; textLanguage: string | null } | null;
};

export function SubscriptionManageSection({
  actions,
  status,
  pausedAt,
  pauseUntil,
  nextBillingAt,
  nextChargeAt,
  renewalChargePending,
  busy,
  onPause,
  onResume,
  onSkip,
  onMoveDate,
  onCancel,
  cancellationNotice,
}: Props) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [skipKey, setSkipKey] = useState<string | null>(null);
  const [pauseMonths, setPauseMonths] = useState<number | null>(null);
  const [skipCycle, setSkipCycle] = useState<number | null>(null);
  const [moveDays, setMoveDays] = useState<number | null>(null);
  const [reasonCode, setReasonCode] = useState<SubscriptionCancelReason | null>(null);
  const [reasonText, setReasonText] = useState("");
  const submitting = useRef(false);
  const self = actions?.selfService ?? null;
  // Same date format as the shopper's orders (the page's language, the market's time zone).
  const longDate = (iso: string | null | undefined) => (iso ? formatOrderDate(iso, { long: true, timeZone, locale }) || null : null);
  const pausedDate = longDate(pausedAt);
  const resumeDate = longDate(pauseUntil);

  // N5: an action the market keeps for its team shows "contact us" instead of the button.
  const pauseOff = Boolean(self && !self.pause.allowed);
  const skipOff = Boolean(self && !self.skip.allowed);
  const moveOff = Boolean(self && !self.moveDate.allowed);
  const skipMonths = self?.skip.months ?? [];
  const pauseChoices = self ? Array.from({ length: Math.max(0, self.pause.maxMonths) }, (_, index) => index + 1) : [];
  const moveChoices =
    self && nextBillingAt && self.moveDate.allowed
      ? Array.from({ length: self.moveDate.maxDays - self.moveDate.minDays + 1 }, (_, index) => self.moveDate.minDays + index).filter(
          (days) => days !== 0,
        )
      : [];
  const canMove = Boolean(onMoveDate) && actions?.canSkip && moveChoices.length > 0;
  const offerPause = Boolean(actions?.canPause && self?.pause.allowed);
  // When the chosen pause would end: the backend works it out on the subscription's own clock
  // (a test clock in QA), so the browser's clock never decides a subscription date.
  const pauseEndPreview = longDate(self?.pause.options?.find((option) => option.months === pauseMonths)?.until ?? null);

  function ask(action: PendingAction) {
    setPending(action);
    if (action === "pause") setPauseMonths(pauseChoices.length === 1 ? pauseChoices[0]! : null);
    if (action === "skip") setSkipCycle(skipMonths[0]?.cycleNumber ?? null);
    if (action === "move") setMoveDays(null);
    if (action === "cancelReason") {
      setReasonCode(null);
      setReasonText("");
    }
  }

  function close() {
    setPending(null);
  }

  async function run(work: () => Promise<void>) {
    if (busy || submitting.current) return;
    submitting.current = true;
    try {
      await work();
      setPending(null);
    } catch {
      // The page shows the backend message. A failed skip keeps its Idempotency-Key.
    } finally {
      submitting.current = false;
    }
  }

  function confirmSkip() {
    return run(async () => {
      const key = skipKey ?? newSkipKey();
      setSkipKey(key);
      await onSkip(key, self ? skipCycle : null);
      setSkipKey(null);
    });
  }

  function movedDate(days: number): string | null {
    if (!nextBillingAt) return null;
    return longDate(new Date(new Date(nextBillingAt).getTime() + days * DAY_MS).toISOString());
  }

  const keepButton = (label: MessageKey = "subs.manage.keep") => (
    <button type="button" className="ms-3 h-11 underline" disabled={busy} onClick={close}>
      {t(label)}
    </button>
  );

  // F61/F66: the emails' "Skip this month" (#skip) and "Cancel your subscription" (#cancel) open
  // that step here and bring it into view, when it is offered.
  const sectionRef = useRef<HTMLElement>(null);
  const canOpenSkip = Boolean(actions?.canSkip && !skipOff && skipMonths.length > 0);
  useEmailLinkAnchor("skip", canOpenSkip, () => ask("skip"), sectionRef);
  useEmailLinkAnchor("cancel", Boolean(actions?.canCancel), () => ask("cancelReason"), sectionRef);

  return (
    <section
      id="skip"
      ref={sectionRef}
      className="flex scroll-mt-28 flex-col gap-3.5 rounded-[20px] border border-[#E6DCCB] bg-white p-[22px]"
      aria-labelledby="manage-subscription"
    >
      <div className="flex flex-col gap-3">
        <h2 id="manage-subscription" className="m-0 text-lg font-semibold">
          {t("subs.manage.title")}
        </h2>
        {status === "PAUSED" ? (
          <p className="m-0 text-[0.9rem]">
            {pausedDate ? t("subs.manage.pausedOn", { date: pausedDate }) : t("subs.manage.paused")}
            {resumeDate ? <> {t("subs.manage.resumesOn", { date: resumeDate })}</> : null}
          </p>
        ) : null}
        {renewalChargePending ? (
          <p className={`${orderNotice} ${orderNoticeTone.error}`} role="status">
            {t(RENEWAL_CHARGE_PENDING_WARNING)}
          </p>
        ) : null}

        {pending === "pause" ? (
          <div>
            <p className="m-0 text-[0.9rem]">{t("subs.manage.pauseConfirmText")}</p>
            {self ? (
              <fieldset className="m-0 mt-3 border-0 p-0">
                <legend className="mb-2 text-[0.9rem] font-semibold">{t("subs.manage.pauseHowLong")}</legend>
                <div className="flex flex-wrap gap-2">
                  {pauseChoices.map((months) => (
                    <label key={months} className={choiceClass}>
                      <input
                        type="radio"
                        name="pause-months"
                        checked={pauseMonths === months}
                        onChange={() => setPauseMonths(months)}
                      />
                      {t("subs.manage.pauseMonths", { count: months })}
                    </label>
                  ))}
                </div>
                {pauseEndPreview ? (
                  <p className="m-0 mt-2 text-[0.85rem] font-semibold" data-testid="pause-end-preview">
                    {t("subs.manage.resumesOn", { date: pauseEndPreview })}
                  </p>
                ) : null}
                <p className="m-0 mt-2 text-[0.85rem] text-[#6E5A50]">{t("subs.manage.pauseAutoResume")}</p>
              </fieldset>
            ) : null}
            <button
              type="button"
              className={`mt-3 ${buttonClass}`}
              disabled={busy || (Boolean(self) && pauseMonths === null)}
              onClick={() => void run(() => onPause(self ? pauseMonths : null))}
            >
              {t("subs.manage.confirmPause")}
            </button>
            {keepButton()}
          </div>
        ) : null}

        {pending === "resume" ? (
          <div>
            <p className="m-0 text-[0.9rem]">{t("subs.manage.resumeConfirmText")}</p>
            <button type="button" className={`mt-3 ${buttonClass}`} disabled={busy} onClick={() => void run(onResume)}>
              {t("subs.manage.confirmResume")}
            </button>
            {keepButton("subs.manage.stayPaused")}
          </div>
        ) : null}

        {pending === "skip" ? (
          <div>
            {self && skipMonths.length > 1 ? (
              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 text-[0.9rem] font-semibold">{t("subs.manage.skipWhich")}</legend>
                <div className="flex flex-col gap-2">
                  {skipMonths.map((month) => (
                    <label key={month.cycleNumber} className={choiceClass}>
                      <input
                        type="radio"
                        name="skip-month"
                        checked={skipCycle === month.cycleNumber}
                        onChange={() => setSkipCycle(month.cycleNumber)}
                      />
                      {t("subs.manage.skipDateOption", { date: longDate(month.chargeAt) ?? "" })}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <p className="m-0 mt-2 text-[0.9rem]">{t("subs.manage.skipConfirmText")}</p>
            <button type="button" className={`mt-3 ${buttonClass}`} disabled={busy} onClick={() => void confirmSkip()}>
              {t("subs.manage.confirmSkip")}
            </button>
            {keepButton("subs.manage.keepNextMonth")}
          </div>
        ) : null}

        {pending === "move" && onMoveDate ? (
          <div>
            <Select
              label={t("subs.manage.moveDateWhich")}
              placeholder={t("subs.manage.moveDatePlaceholder")}
              value={moveDays == null ? "" : String(moveDays)}
              options={moveChoices.flatMap((days) => {
                const label = movedDate(days);
                // Only days with a real date (none while the next charge date is unknown).
                return label ? [{ value: String(days), label }] : [];
              })}
              onChange={(next) => setMoveDays(Number(next))}
              className="flex flex-col gap-2 text-[0.9rem]"
              labelClassName="font-semibold"
              triggerClassName="flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#E6DCCB] bg-white px-3 text-start outline-none focus-visible:border-[#8E4636] aria-expanded:border-[#8E4636]"
            />
            <p className="m-0 mt-2 text-[0.9rem]">{t("subs.manage.moveDateConfirmText")}</p>
            <button
              type="button"
              className={`mt-3 ${buttonClass}`}
              disabled={busy || moveDays === null}
              onClick={() => void run(() => onMoveDate(moveDays as number))}
            >
              {t("subs.manage.confirmMoveDate")}
            </button>
            {keepButton("subs.manage.keepDate")}
          </div>
        ) : null}

        {pending === "cancelReason" ? (
          <div>
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2 text-[0.9rem] font-semibold">{t("subs.manage.cancelWhy")}</legend>
              <div className="flex flex-col gap-2">
                {SUBSCRIPTION_CANCEL_REASONS.map((code) => (
                  <label key={code} className={choiceClass}>
                    <input type="radio" name="cancel-reason" checked={reasonCode === code} onChange={() => setReasonCode(code)} />
                    {t(CANCEL_REASON_LABEL[code])}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-3 flex flex-col gap-2 text-[0.9rem]">
              <span>{t("subs.manage.cancelTellUs")}</span>
              <textarea
                className="min-h-20 rounded-xl border border-[#E6DCCB] p-3"
                maxLength={500}
                value={reasonText}
                onChange={(event) => setReasonText(event.target.value)}
              />
            </label>
            <button
              type="button"
              className={`mt-3 ${buttonClass}`}
              disabled={busy}
              onClick={() => setPending(offerPause ? "cancelOffer" : "cancel")}
            >
              {t("subs.manage.continue")}
            </button>
            {keepButton()}
          </div>
        ) : null}

        {pending === "cancelOffer" ? (
          <div>
            <p className="m-0 text-[0.9rem] font-semibold">{t("subs.manage.pauseInsteadTitle")}</p>
            <p className="m-0 mt-1 text-[0.9rem]">{t("subs.manage.pauseInsteadText", { count: self?.pause.maxMonths ?? 1 })}</p>
            <button type="button" className={`mt-3 ${buttonClass}`} disabled={busy} onClick={() => ask("pause")}>
              {t("subs.manage.pauseInstead")}
            </button>
            <button type="button" className="ms-3 h-11 underline" disabled={busy} onClick={() => setPending("cancel")}>
              {t("subs.manage.continueToCancel")}
            </button>
          </div>
        ) : null}

        {pending === "cancel" ? (
          <div>
            {/* U96: plain words, and the payment that won't be taken, by date. */}
            <p className="m-0 text-[0.9rem]">
              {longDate(nextChargeAt)
                ? t("subs.manage.cancelConfirmDated", { date: longDate(nextChargeAt) ?? "" })
                : t("subs.manage.cancelConfirmText")}
            </p>
            {cancellationNotice ? (
              <p className="m-0 mt-2 whitespace-pre-line text-[0.9rem]" lang={cancellationNotice.textLanguage ?? undefined}>
                {cancellationNotice.text}
              </p>
            ) : null}
            <button
              type="button"
              className={`mt-3 ${orderCancelConfirm}`}
              disabled={busy}
              onClick={() => void run(() => onCancel({ reasonCode, reason: reasonText.trim() || null }))}
            >
              {t("subs.detail.confirmCancel")}
            </button>
            {keepButton()}
          </div>
        ) : null}

        {pending ? null : (
          <div className="flex flex-col">
            {actions?.canSkip ? (
              skipOff ? (
                <ContactRow label={t("subs.manage.skip")} text={t("subs.manage.contactUs")} />
              ) : (
                <ManageRow label={t("subs.manage.skip")} name={t("subs.manage.skipName")} disabled={busy} onClick={() => ask("skip")} />
              )
            ) : null}
            {actions?.canSkip && onMoveDate && self ? (
              moveOff ? (
                <ContactRow label={t("subs.manage.moveDate")} text={t("subs.manage.contactUs")} />
              ) : canMove ? (
                <ManageRow label={t("subs.manage.moveDate")} name={t("subs.manage.moveDateName")} disabled={busy} onClick={() => ask("move")} />
              ) : null
            ) : null}
            {actions?.canPause ? (
              pauseOff ? (
                <ContactRow label={t("subs.manage.pause")} text={t("subs.manage.contactUs")} />
              ) : (
                <ManageRow label={t("subs.manage.pause")} name={t("subs.manage.pauseName")} disabled={busy} onClick={() => ask("pause")} />
              )
            ) : null}
            {actions?.canResume ? (
              <ManageRow label={t("subs.manage.resume")} name={t("subs.manage.resumeName")} disabled={busy} onClick={() => ask("resume")} />
            ) : null}
            {actions?.canCancel ? (
              <ManageRow label={t("subs.manage.cancel")} name={t("subs.manage.cancelName")} disabled={busy} danger onClick={() => ask("cancelReason")} />
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

function ManageRow({
  label,
  name,
  danger,
  disabled,
  onClick,
}: {
  label: string;
  name: string;
  danger?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={name}
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center justify-between border-t border-[#EDE4D6] py-3.5 text-start text-[15px] first:border-t-0 disabled:opacity-60 ${danger ? "text-[#8E4636]" : "text-[#2B1D17]"}`}
    >
      <span>{label}</span>
      <span aria-hidden="true" className="text-[#B9A68F] rtl:-scale-x-100">›</span>
    </button>
  );
}

/** N5: an action the market keeps for its team: the label and a link to contact the team. */
function ContactRow({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex w-full items-center justify-between gap-3 border-t border-[#EDE4D6] py-3.5 text-[15px] text-[#6E5A50] first:border-t-0">
      <span>{label}</span>
      <LocaleLink href={SUBSCRIPTION_CONTACT_HREF} className="text-[0.9rem] text-[#2B1D17] underline">
        {text}
      </LocaleLink>
    </div>
  );
}
