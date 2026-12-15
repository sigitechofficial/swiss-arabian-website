"use client";

import {
  PaymentFormLoading,
  PaymentLoadingSpinner,
  PaymentOptionsLoading,
  type PaymentFormLoadingKind,
} from "../PaymentFormLoading";
import { useCallback, useEffect, useState } from "react";

import { CheckoutNoOptions } from "./CheckoutNoOptions";
import { useFailureToast } from "@/components/ui/Toaster";
import {
  checkoutCta,
  checkoutError,
  checkoutLegal,
  checkoutLink,
  payMockNote,
  payOptBadge,
  payOptNote,
  payOptPanel,
  payOptTitle,
} from "@/styles/checkoutChrome";
import type { CheckoutStatus } from "../../hooks/useCheckout";
import type { PaymentMethodOption } from "../../types/checkout";
import type { InlinePaymentSession } from "../../utils/startPayment";
import { formatMoney } from "@/lib/format/money";
import { InlineMethodPayment } from "./InlineMethodPayment";
import { TabbyCheckoutCard } from "./TabbyCheckoutCard";
import type { TabbyPrescore } from "../../hooks/useTabbyPrescore";
import type { TabbyLang } from "../../utils/tabby";
import { usePaymentOptions } from "../../hooks/usePaymentOptions";
import type { PayMark } from "../../utils/paymentOptions";
import { cardBrandName } from "../../utils/acceptedCards";
import { TabbyLogo } from "@/components/payments/TabbyLogo";
import { TamaraCheckoutCard } from "./TamaraCheckoutCard";
import type { TamaraPrecheck } from "../../hooks/useTamaraPrecheck";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import { pdpPayMarkTamara } from "@/styles/pdpChrome";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { TextWithLinks, linkSlots } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { usePolicyLinks } from "@/features/site-pages/hooks/usePolicyLinks";
import { BusyLabel, busyButtonProps } from "@/components/ui/BusyContent";

type CheckoutPaymentProps = {
  methods: PaymentMethodOption[];
  countryCode?: string | null;
  selectedId: string | null;
  status: CheckoutStatus;
  submitting: boolean;
  errorMsg: string | null;
  onRetry: () => void;
  onSelect: (id: string) => void | Promise<void>;
  canSubmit: boolean;
  /** Why Pay waits on the card form, said under Pay. */
  payWait?: "loading" | "failed" | null;
  ctaLabel: string;
  amountPayable?: number | null;
  /** The amount's currency; null when not known (the instalment cards then stay hidden). */
  currency: string | null;
  inlinePayment?: InlinePaymentSession | null;
  /** The card form could not be opened: show that and a way to try again (QA-2). */
  inlineFormFailed?: boolean;
  onRetryInlineForm?: () => void;
  onPayNow?: () => void;
  shopperEmail?: string;
  shopperName?: string;
  shopperPhone?: string;
  /** Tabby pre-scoring for this shopper and total. */
  tabbyPrescore?: TabbyPrescore;
  /** Language for Tabby's own wording and snippet. */
  tabbyLang?: TabbyLang;
  /** Tamara pre-check for this shopper and total. */
  tamaraPrecheck?: TamaraPrecheck;
};

export function CheckoutPayment({
  methods,
  countryCode,
  selectedId,
  status,
  submitting,
  errorMsg,
  onRetry,
  onSelect,
  canSubmit,
  payWait = null,
  ctaLabel,
  amountPayable,
  currency,
  inlinePayment = null,
  inlineFormFailed = false,
  onRetryInlineForm,
  onPayNow = () => undefined,
  shopperEmail,
  shopperName,
  shopperPhone,
  tabbyPrescore = { state: "idle" },
  tabbyLang = "en",
  tamaraPrecheck = { state: "idle" },
}: CheckoutPaymentProps) {
  const t = useShopCopy();
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
  const formWait = usePaymentFormWait();
  const { covered, groups, activeKey, activeRow, selectedOpensHere, formReady, hideSubmit, pick, payNow } =
    usePaymentOptions({
      methods,
      selectedId,
      submitting,
      amountPayable,
      inlinePayment,
      onSelect,
      onPayNow,
      tabbyPrescore,
      tabbyLang,
      tamaraPrecheck,
    });
  // Widget key: the method's own (backend `metadata.tamara.publicKey`), else the address's promo key.
  const tamaraSiteKey = useSiteIntegrations().paymentPromos.tamara?.publicKey ?? "";

  // While the order is placed the button keeps this label with a moving sweep; "Placing order" is
  // for screen readers (QA-72).
  const payLabel = activeRow?.surface === "apple_pay"
      ? t("checkout.pay.withWallet", { wallet: "Apple Pay" })
      : activeRow?.surface === "google_pay"
        ? t("checkout.pay.withWallet", { wallet: "Google Pay" })
        : amountPayable == null
          ? t("checkout.cta.place")
          : t("checkout.pay.payAmount", { amount: formatMoney(amountPayable, currency) });

  return (
    <>
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="m-0 font-[family-name:var(--font-display)] text-label font-medium tracking-[0.02em] text-[var(--ink,#241f1b)] uppercase">
            {t("checkout.state.payment")}
          </h2>
          <p className="mt-1 mb-0 text-label text-[var(--ink-2,#5b5148)]">{t("checkout.pay.secure")}</p>
        </div>
        {covered ? (
          <p className={payMockNote}>{t("checkout.pay.covered")}</p>
        ) : (
          <>
            <div className="grid gap-5" role="radiogroup" aria-label={t("subs.checkout.paymentMethod")}>
              {groups.map((group) => (
                // A grid item: min-w-0 so no wide payment widget can stretch the page sideways.
                <div key={group.id} className="min-w-0">
                  {group.title ? (
                    <h3 className="m-0 mb-2 text-body font-semibold text-[var(--ink,#241f1b)]">{group.title}</h3>
                  ) : null}
                  <div className="overflow-hidden rounded-xl border border-[#d3d8df] bg-white">
                    {group.rows.map((row) => {
                      const on = row.key === activeKey;
                      const dropReady = formReady(row);
                      return (
                        <div key={row.key} className={`border-t border-[#d3d8df] first:border-t-0 ${row.disabled ? "opacity-55" : ""}`}>
                          <label className={`flex min-h-14 items-center gap-3 px-4 py-3.5 ${row.disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
                            <input
                              type="radio"
                              name="payMethod"
                              value={row.key}
                              checked={on}
                              disabled={submitting || row.disabled}
                              onChange={() => pick(row)}
                              className="size-[18px] accent-copper"
                              // Name the option by what the shopper sees, never by the internal key in `value`.
                              aria-label={row.title}
                              aria-describedby={row.sub ? `pay-opt-note-${row.key}` : undefined}
                            />
                            {row.wallets?.map((kind) => <WalletMark key={kind} kind={kind} />)}
                            {row.tabby !== undefined ? <TabbyLogo /> : null}
                            {row.tamara !== undefined ? <span className={pdpPayMarkTamara} aria-hidden="true">tamara</span> : null}
                            <span className="min-w-0 flex-1">
                              <span className={payOptTitle}>{row.title}</span>
                              {row.sub ? <span id={`pay-opt-note-${row.key}`} className={payOptNote}>{row.sub}</span> : null}
                            </span>
                            {row.marks?.length ? <BrandMarks marks={row.marks} /> : null}
                            {row.badge ? <span className={payOptBadge}>{row.badge}</span> : null}
                          </label>
                          {on && row.surface ? (
                            <div className={payOptPanel}>
                              {dropReady && inlinePayment ? (
                                <InlineMethodPayment
                                  session={inlinePayment}
                                  surface={row.surface}
                                  email={shopperEmail}
                                  name={shopperName}
                                  phone={shopperPhone}
                                  country={countryCode}
                                />
                              ) : (inlineFormFailed && !inlinePayment) || formWait.overLimit(row.key) ? (
                                <div className="flex flex-col items-start gap-2" role="alert">
                                  <p className={payMockNote}>{t("checkout.pay.cardFormFailed")}</p>
                                  <button
                                    type="button"
                                    className="text-label underline underline-offset-4"
                                    // Ask for the form again, and send the choice again: the wait
                                    // can be for the server to take the chosen method (QA-55).
                                    onClick={() => {
                                      formWait.restart();
                                      onRetryInlineForm?.();
                                      if (row.zoneId) void onSelect(row.zoneId);
                                    }}
                                  >
                                    {t("tryAgain")}
                                  </button>
                                </div>
                              ) : (
                                <FormWaitNote
                                  wait={formWait}
                                  rowKey={row.key}
                                  kind={row.surface}
                                  text={
                                    row.surface === "apple_pay" || row.surface === "google_pay"
                                      ? t("checkout.pay.loadingWallet", { wallet: row.title })
                                      : t("checkout.pay.loadingCardForm")
                                  }
                                />
                              )}
                            </div>
                          ) : null}
                          {on && row.tabby !== undefined && !row.disabled && currency && amountPayable != null && amountPayable > 0 ? (
                            <div className={payOptPanel}>
                              <TabbyCheckoutCard
                                config={row.tabby || null}
                                total={amountPayable}
                                currency={currency}
                                lang={tabbyLang}
                              />
                            </div>
                          ) : null}
                          {on && row.tamara !== undefined && !row.disabled && currency && amountPayable != null && amountPayable > 0 ? (
                            <div className={payOptPanel}>
                              <TamaraCheckoutCard
                                publicKey={row.tamara || tamaraSiteKey}
                                total={amountPayable}
                                currency={currency}
                                lang={tabbyLang}
                              />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            {!methods.length ? (
              status === "loading" ? (
                <PaymentOptionsLoading label={t("checkout.pay.loadingOptions")} />
              ) : (
                <CheckoutNoOptions message={t("checkout.pay.noOptions")} />
              )
            ) : null}
            {selectedOpensHere ? (
              <button
                type="button"
                className={checkoutCta}
                disabled={!canSubmit || submitting}
                aria-describedby={payWait ? "pay-wait-note" : undefined}
                {...busyButtonProps(submitting)}
                onClick={payNow}
              >
                <BusyLabel fill busy={submitting} status={t("checkout.cta.placing")}>
                  <span>{payLabel}</span>
                </BusyLabel>
              </button>
            ) : null}
            {selectedOpensHere && payWait ? (
              // A greyed Pay says why (tester 2026-12-12).
              <p id="pay-wait-note" className={`${payMockNote} m-0 mt-2 flex items-center justify-center gap-2 text-center`}>
                {payWait === "loading" ? <PaymentLoadingSpinner /> : null}
                <span>{t(payWait === "failed" ? "checkout.pay.cardFormDidNotLoad" : "checkout.pay.waitingForCardForm")}</span>
              </p>
            ) : null}
          </>
        )}
      </div>

      {errorMsg ? (
        <p className={checkoutError} role="alert">
          {errorMsg}
          {status === "error" ? (
            <>
              {" "}
              <button type="button" className={checkoutLink} onClick={onRetry}>
                {t("tryAgain")}
              </button>
            </>
          ) : null}
        </p>
      ) : null}

      <button
        type="submit"
        className={checkoutCta}
        id="place-order"
        disabled={!canSubmit}
        hidden={hideSubmit}
        {...busyButtonProps(submitting)}
      >
        <BusyLabel fill busy={submitting} status={t("checkout.cta.placing")}>
          {/* No arrow on the checkout button (owner, 2026-12-11; QA-131: "Continue to payment" kept it). */}
          <span>{ctaLabel}</span>
        </BusyLabel>
      </button>
      <CheckoutLegal />
    </>
  );
}

/** What the customer accepts by placing the order, with the pages it refers to. */
function CheckoutLegal() {
  const t = useShopCopy();
  // The market's published policies (UAE-G457), never one market's address written here.
  const policies = usePolicyLinks();
  return (
    <p className={checkoutLegal}>
      <TextWithLinks
        text={t("checkout.legal", linkSlots(["terms", "privacy", "returns"]))}
        links={{
          terms: policies.TERMS ? (
            <LocaleLink href={policies.TERMS} className={checkoutLink}>
              {t("checkout.legalTerms")}
            </LocaleLink>
          ) : (
            t("checkout.legalTerms")
          ),
          privacy: policies.PRIVACY ? (
            <LocaleLink href={policies.PRIVACY} className={checkoutLink}>
              {t("checkout.legalPrivacy")}
            </LocaleLink>
          ) : (
            t("checkout.legalPrivacy")
          ),
          returns: (
            <LocaleLink href="/return-terms" className={checkoutLink}>
              {t("returnsPolicy.termsLink")}
            </LocaleLink>
          ),
        }}
      />
    </p>
  );
}

/** Apple Pay's or Google Pay's own mark beside a payment row (both brands). */
export function WalletMark({ kind }: { kind: "apple" | "google" }) {
  if (kind === "apple") {
    return (
      <span className="grid size-6 shrink-0 place-items-center text-[#111]" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path fill="currentColor" d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 6.9 1.2 9.2.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.2-2.6-.1 0-2.4-.9-2.4-3.7zM14.6 6.6c.6-.8 1.1-1.8 1-2.8-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.8-1 2.8 1.1.1 2.2-.5 2.9-1.5z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="grid size-6 shrink-0 place-items-center" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
        <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24z" />
        <path fill="#FBBC05" d="M5.4 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4V6.5H1.4C.5 8.2 0 10 0 12s.5 3.8 1.4 5.5l4-3.1z" />
        <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z" />
      </svg>
    </span>
  );
}

/**
 * The method's cards as chips, from tablets (D218: the market's own list, set in the admin). On
 * phones the option's own line already names them ("Visa, Mastercard, Amex"), and chips beside the
 * radio squeezed "Credit or debit card" onto two lines (QA-40 follow-up). Visa, Mastercard and Amex
 * have their marks; other schemes show their name in the same chip.
 */
function BrandMarks({ marks }: { marks: PayMark[] }) {
  if (!marks.length) return null;
  return (
    <span className="flex max-w-[50%] shrink-0 flex-wrap items-center justify-end gap-1 max-[767px]:hidden" aria-hidden="true">
      {marks.map((code) => (
        <BrandMark key={code} code={code} />
      ))}
    </span>
  );
}

function BrandMark({ code }: { code: string }) {
  if (code === "VISA") {
    return (
      <span className="grid h-5 min-w-8 place-items-center rounded-[3px] border border-[#1a1f71] bg-white px-1 text-caption font-bold tracking-wide text-[#1a1f71]">VISA</span>
    );
  }
  if (code === "MASTERCARD") {
    return (
      <span className="grid h-5 w-7 place-items-center rounded-[3px] border border-[#e4e0d8] bg-white">
        <svg width="16" height="10" viewBox="0 0 16 10">
          <circle cx="6" cy="5" r="4" fill="#eb001b" />
          <circle cx="10" cy="5" r="4" fill="#f79e1b" />
          <path d="M8 2.2a4 4 0 0 1 0 5.6 4 4 0 0 1 0-5.6z" fill="#ff5f00" />
        </svg>
      </span>
    );
  }
  if (code === "AMEX") {
    return (
      <span className="grid h-5 min-w-8 place-items-center rounded-[3px] border border-[#2e77bc] bg-white px-1 text-caption font-bold tracking-wide text-[#2e77bc]">AMEX</span>
    );
  }
  return (
    <span className="grid h-5 min-w-8 place-items-center rounded-[3px] border border-[#e4e0d8] bg-white px-1 text-caption font-semibold text-[var(--ink-2,#5b5148)]" dir="ltr">
      {cardBrandName(code)}
    </span>
  );
}

/** How long a chosen way to pay may take to show its form before the shopper is offered a retry. */
export const PAYMENT_FORM_WAIT_LIMIT_MS = 12000;

/**
 * Times the wait for a chosen option's card or wallet form. A form that never came (the server not
 * taking the choice, a provider that never answered) showed "Loading…" for good (QA-55).
 */
function usePaymentFormWait() {
  const [late, setLate] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const markLate = useCallback((rowKey: string, at: number) => setLate(`${rowKey}|${at}`), []);
  const restart = useCallback(() => {
    setLate(null);
    setRound((value) => value + 1);
  }, []);
  return {
    overLimit: (rowKey: string) => late === `${rowKey}|${round}`,
    restart,
    markLate,
    round,
  };
}

/** The "Loading…" line while a form is on its way; past the limit the panel offers a retry. */
function FormWaitNote({
  wait,
  rowKey,
  kind,
  text,
}: {
  wait: ReturnType<typeof usePaymentFormWait>;
  rowKey: string;
  /** What is coming: the card form, or the wallet's button (C120: its shape shows meanwhile). */
  kind: PaymentFormLoadingKind;
  text: string;
}) {
  const { markLate, round } = wait;
  useEffect(() => {
    const timer = window.setTimeout(() => markLate(rowKey, round), PAYMENT_FORM_WAIT_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, [markLate, rowKey, round]);
  return <PaymentFormLoading kind={kind} label={text} />;
}

