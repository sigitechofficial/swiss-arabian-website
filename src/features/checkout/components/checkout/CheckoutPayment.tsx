"use client";

import {
  PaymentFormLoading,
  PaymentLoadingSpinner,
  PaymentOptionsLoading,
} from "../PaymentFormLoading";
import { useState, type ReactNode } from "react";

import { CheckoutNoOptions } from "./CheckoutNoOptions";
import { useFailureToast } from "@/components/ui/Toaster";
import {
  cbox,
  cboxHead,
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
import { optionsNotKnownYet } from "../../utils/optionsNotKnownYet";
import type { PaymentMethodOption } from "../../types/checkout";
import type { InlinePaymentSession } from "../../utils/startPayment";
import { formatMoney } from "@/lib/format/money";
import { InlineMethodPayment } from "./InlineMethodPayment";
import { TabbyCheckoutCard } from "./TabbyCheckoutCard";
import type { TabbyPrescore } from "../../hooks/useTabbyPrescore";
import type { TabbyLang } from "../../utils/tabby";
import { usePaymentOptions } from "../../hooks/usePaymentOptions";
import { usePaymentFormWait } from "../../hooks/usePaymentFormWait";
import type { CardFormIssue } from "../../utils/cardFormIssue";
import type { PayMark } from "../../utils/paymentOptions";
import { PaymentBadge } from "@/components/payments/PaymentBadge";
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
  /** The total is being worked out after a bag change: Pay says so with the busy ring, and waits. */
  updating?: boolean;
  amountPayable?: number | null;
  /** The amount's currency; null when not known (the instalment cards then stay hidden). */
  currency: string | null;
  inlinePayment?: InlinePaymentSession | null;
  /** The card form could not be opened: show that and a way to try again (QA-2). */
  inlineFormFailed?: boolean;
  /** Why it could not be opened (the words shown); null = no reason known. */
  inlineFormIssue?: CardFormIssue | null;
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
  /** The market's rules hide every method for this order. */
  allHidden?: boolean;
  /** Above the methods, also when nothing is left to pay (store credit). */
  before?: ReactNode;
};

export function CheckoutPayment({
  methods,
  countryCode,
  selectedId,
  status,
  submitting,
  updating = false,
  errorMsg,
  onRetry,
  onSelect,
  canSubmit,
  allHidden = false,
  payWait = null,
  ctaLabel,
  amountPayable,
  currency,
  inlinePayment = null,
  inlineFormFailed = false,
  inlineFormIssue = null,
  onRetryInlineForm,
  onPayNow = () => undefined,
  shopperEmail,
  shopperName,
  shopperPhone,
  tabbyPrescore = { state: "idle" },
  tabbyLang = "en",
  tamaraPrecheck = { state: "idle" },
  before,
}: CheckoutPaymentProps) {
  const t = useShopCopy();
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(errorMsg, { inline: true });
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
  // The chosen option's form, timed while it has not come (one shared rule, both brands).
  const [waitRound, setWaitRound] = useState(0);
  const formOverLimit = usePaymentFormWait(
    activeRow?.surface && !(formReady(activeRow) && inlinePayment) ? `${activeRow.key}|${waitRound}` : null,
  );
  // The chosen option says itself that its form did not load (the alert in its row): the Pay button
  // then points at that alert instead of saying it a second time under the button (owner, 2026-12-22).
  const rowIssueShown = Boolean(
    activeRow?.surface &&
      !(formReady(activeRow) && inlinePayment) &&
      ((inlineFormFailed && !inlinePayment) || formOverLimit),
  );
  const payNote = payWait === "failed" && rowIssueShown ? null : payWait;
  // Widget key: the method's own (backend `metadata.tamara.publicKey`), else the address's promo key.
  const tamaraSiteKey = useSiteIntegrations().paymentPromos.tamara?.publicKey ?? "";

  // While the order is placed the button keeps this label with a moving sweep; "Placing order" is
  // for screen readers (QA-72).
  const payBusy = submitting || updating;
  const payBusyStatus = submitting ? t("checkout.cta.placing") : t("checkout.summary.updatingTotal");
  const payLabel = updating && !submitting
    ? t("checkout.summary.updatingTotal")
    : activeRow?.surface === "apple_pay"
      ? t("checkout.pay.withWallet", { wallet: "Apple Pay" })
      : activeRow?.surface === "google_pay"
        ? t("checkout.pay.withWallet", { wallet: "Google Pay" })
        : amountPayable == null
          ? t("checkout.cta.place")
          : t("checkout.pay.payAmount", { amount: formatMoney(amountPayable, currency) });

  return (
    <>
      {/* The same section shell as every other checkout step (owner, 2026-12-22: "why the payment card
          layout is different, the other cards don't have a background"). */}
      <section className={cbox}>
        <header className={`${cboxHead} flex-wrap gap-y-1`}>
          <h2>{t("checkout.state.payment")}</h2>
          <p className="m-0 text-label text-[var(--ink-2,#5b5148)]">{t("checkout.pay.secure")}</p>
        </header>
        <div className="flex flex-col gap-3">
        {before}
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
                  <div className="overflow-hidden rounded-xl border border-[var(--line,#d9ccb4)] bg-white">
                    {group.rows.map((row) => {
                      const on = row.key === activeKey;
                      const dropReady = formReady(row);
                      return (
                        <div key={row.key} className={`border-t border-[var(--line,#d9ccb4)] first:border-t-0 ${row.disabled ? "opacity-55" : ""}`}>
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
                              ) : (inlineFormFailed && !inlinePayment) || formOverLimit ? (
                                <div className="flex flex-col items-start gap-2" role="alert" id="pay-form-issue">
                                  <p className={payMockNote}>
                                    {t(
                                      inlineFormIssue?.kind === "unavailable"
                                        ? "checkout.pay.cardUnavailable"
                                        : "checkout.pay.cardFormFailed",
                                    )}
                                  </p>
                                  <button
                                    type="button"
                                    className="text-label underline underline-offset-4"
                                    // Ask for the form again, and send the choice again: the wait
                                    // can be for the server to take the chosen method (QA-55).
                                    onClick={() => {
                                      setWaitRound((value) => value + 1);
                                      onRetryInlineForm?.();
                                      if (row.zoneId) void onSelect(row.zoneId);
                                    }}
                                  >
                                    {t("tryAgain")}
                                  </button>
                                </div>
                              ) : (
                                <PaymentFormLoading
                                  kind={row.surface}
                                  label={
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
              optionsNotKnownYet(status) ? (
                <PaymentOptionsLoading label={t("checkout.pay.loadingOptions")} />
              ) : (
                <CheckoutNoOptions message={t(allHidden ? "checkout.pay.allHidden" : "checkout.pay.noOptions")} />
              )
            ) : null}
          </>
        )}
        </div>
      </section>

      {/* Pay sits with "Place order", under the section, for every option. */}
      {covered ? null : (
        <>
          {selectedOpensHere ? (
            <button
              type="button"
              className={checkoutCta}
              disabled={!canSubmit || payBusy}
              aria-describedby={payNote ? "pay-wait-note" : rowIssueShown ? "pay-form-issue" : undefined}
              {...busyButtonProps(payBusy)}
              onClick={payNow}
            >
              <BusyLabel fill busy={payBusy} status={payBusyStatus}>
                <span>{payLabel}</span>
              </BusyLabel>
            </button>
          ) : null}
          {selectedOpensHere && payNote ? (
            // A greyed Pay says why (tester 2026-12-12).
            <p id="pay-wait-note" className={`${payMockNote} m-0 mt-2 flex items-center justify-center gap-2 text-center`}>
              {payNote === "loading" ? <PaymentLoadingSpinner /> : null}
              <span>{t(payNote === "failed" ? "checkout.pay.cardFormDidNotLoad" : "checkout.pay.waitingForCardForm")}</span>
            </p>
          ) : null}
        </>
      )}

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
        {...busyButtonProps(payBusy)}
      >
        <BusyLabel fill busy={payBusy} status={payBusyStatus}>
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
 * radio squeezed "Credit or debit card" onto two lines (QA-40 follow-up). The badges
 * are the footer's (PaymentBadge).
 */
function BrandMarks({ marks }: { marks: PayMark[] }) {
  if (!marks.length) return null;
  return (
    <span className="flex max-w-[50%] shrink-0 flex-wrap items-center justify-end gap-1 max-[767px]:hidden" aria-hidden="true">
      {marks.map((code) => (
        <PaymentBadge key={code} code={code} decorative className="h-5" />
      ))}
    </span>
  );
}


