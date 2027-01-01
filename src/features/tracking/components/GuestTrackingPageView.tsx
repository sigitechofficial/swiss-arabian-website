"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { ReplacementForLine } from "@/features/orders/components/ReplacementForLine";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountStatusPill } from "@/features/account/components/AccountStatus";
import {
  CheckoutSpinnerState,
  CheckoutStateShell,
} from "@/features/checkout/components/CheckoutStateShell";
import { formatMoney } from "@/lib/format/money";
import { customerOrderNote, customerOrderStatusDisplay, formatOrderDate, trackingUnitCount } from "@/features/orders/utils/orderStatus";
import {
  checkoutCta,
  checkoutCtaInline,
  checkoutDoneActions,
  checkoutError,
  checkoutLink,
  checkoutNote,
  fldFull,
} from "@/styles/checkoutChrome";
import {
  trackBadge,
  trackCard,
  trackCardBody,
  trackColumn,
  trackEyebrow,
  trackFootnote,
  trackHeader,
  trackIntro,
  trackResultColumn,
  trackTitle,
} from "@/styles/trackChrome";
import { accountPageHeading, accountPanel, accountPanelBody, accountPanelHead, accountPanelTitle } from "@/styles/accountChrome";
import { PackageSearch } from "lucide-react";
import { AfterSalesRequestsPanel, AfterSalesStart } from "@/features/afterSales/components/OrderAfterSalesPanels";
import { useGuestOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { useGuestTracking } from "../hooks/useOrderTrackingLookup";
import { OrderTrackingPanel } from "./OrderTrackingPanel";
import { BankTransferDetails } from "@/features/orders/components/BankTransferDetails";
import { OrderRefundsPanel } from "@/features/orders/components/OrderRefundsPanel";
import { readCustomerRefunds } from "@/features/orders/utils/orderRefunds";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";

/**
 * Public order tracking. Proof is the customer's own sign-in, or for a guest the link from the
 * order email, the email or phone given at checkout, or the access token the checkout kept on
 * this device (UAE-G716); never the order number alone.
 */
export function GuestTrackingPageView({ orderNumber }: { orderNumber: string }) {
  const {
    pathname,
    isAuthenticated,
    loading,
    summary,
    timeline,
    guestProof,
    hasProof,
    ownOrder,
    notInAccount,
    proofRejected,
    contactInput,
    setContactInput,
    formError: formErrorKind,
    lookup,
  } = useGuestTracking(orderNumber);
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  // Returns and exchanges here are for the guest who opened the order (same proof).
  const afterSales = useGuestOrderAfterSales({
    orderNumber: guestProof ? (summary?.orderNumber ?? orderNumber) : "",
    proof: guestProof,
    customerState: summary?.customerState,
  });
  const formError =
    formErrorKind === "empty" ? t("track.errContact") : null;

  if (loading) {
    return (
      <CheckoutStateShell current={t("track.trackOrder")}>
        <CheckoutSpinnerState title={t("track.lookingUp")} />
      </CheckoutStateShell>
    );
  }

  if (summary) {
    const { label, tone } = customerOrderStatusDisplay(summary.customerState, t);
    const note = customerOrderNote(summary.customerState, t);
    const units = trackingUnitCount(summary);
    return (
      <CheckoutStateShell current={t("track.trackOrder")}>
        <div className={trackResultColumn} data-weight-cap="">
          <header className={trackHeader}>
            <p className={trackEyebrow}>{t("track.eyebrow")}</p>
            <h1 className={accountPageHeading}>
              <bdi>{orderDisplayNumber(summary)}</bdi>
            </h1>
            <p className={trackIntro}>
              {t("orders.placedOn", { date: formatOrderDate(summary.createdAt, { long: true, locale, timeZone }) })} ·{" "}
              {t("account.itemCount", { count: units })} ·{" "}
              {formatMoney(Number(summary.total), summary.currency)}
            </p>
            <ReplacementForLine
              replacementFor={summary.replacementFor}
              text={t("orders.replacementFor", linkSlots(["order"]))}
              className={trackIntro}
            />
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <AccountStatusPill label={label} tone={tone} />
              {note ? <AccountStatusPill {...note} /> : null}
            </div>
            {guestProof ? (
              <div className="mt-5 flex justify-center">
                <AfterSalesStart state={afterSales} align="center" />
              </div>
            ) : null}
          </header>

          {summary.bankTransfer ? (
            <section className={accountPanel} aria-labelledby="bank-transfer">
              <header className={accountPanelHead}>
                <h2 id="bank-transfer" className={accountPanelTitle}>{t("orders.bankTransfer.title")}</h2>
              </header>
              <div className={accountPanelBody}>
                <BankTransferDetails transfer={summary.bankTransfer} />
              </div>
            </section>
          ) : null}

          {/* No cancelling here: the track page only follows the order (cancelling is on the account's order page). */}
          <OrderTrackingPanel summary={summary} timeline={timeline}>
            {/* An older backend sends no refunds here. */}
            <OrderRefundsPanel refunds={readCustomerRefunds(summary.refunds)} currency={summary.currency} />
          </OrderTrackingPanel>

          {guestProof ? (
            <AfterSalesRequestsPanel
              state={afterSales}
              source={{ mode: "guest", orderNumber: summary.orderNumber, proof: guestProof }}
            />
          ) : null}

          <div className={`${checkoutDoneActions} pt-4`}>
            {ownOrder ? (
              <LocaleLink
                className={`${checkoutCta} ${checkoutCtaInline}`}
                href={`/account/orders/${encodeURIComponent(summary.orderId)}`}
              >
                <span>{t("track.viewFullOrder")}</span>
              </LocaleLink>
            ) : (
              <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href="/products">
                <span>{t("track.continueShopping")}</span>
              </LocaleLink>
            )}
            <LocaleLink className={checkoutLink} href="/">
              {t("track.returnHome")}
            </LocaleLink>
          </div>
        </div>
      </CheckoutStateShell>
    );
  }

  return (
    <CheckoutStateShell current={t("track.trackOrder")}>
      <div className={trackColumn} data-weight-cap="">
        <header className={trackHeader}>
          <span className={trackBadge} aria-hidden="true">
            <PackageSearch strokeWidth={1.5} />
          </span>
          <p className={trackEyebrow}>{t("track.eyebrow")}</p>
          <h1 className={trackTitle}>{t("track.title")}</h1>
          <p className={trackIntro}>
            {t("track.enterContactFor")}{" "}
            <bdi className="font-semibold text-[var(--ink)]">{orderNumber}</bdi>
            {t("orders.guestEnd")}
          </p>
        </header>

        {notInAccount && !hasProof ? (
          <p className={`${checkoutNote} text-center`}>
            {t("track.notInAccountContact")}
          </p>
        ) : null}

        <form className={trackCard} onSubmit={lookup} noValidate>
          <div className={trackCardBody}>
            {proofRejected || formError ? (
              <p className={checkoutError} role="alert">
                {formError ?? t("track.contactRejected")}
              </p>
            ) : null}
            <label className={fldFull}>
              <span>{t("track.contact")}</span>
              <input
                type="text"
                name="contact"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                dir="ltr"
                placeholder={t("track.contactPlaceholder")}
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
              />
            </label>
            <button type="submit" className={checkoutCta}>
              <span>{t("track.trackOrder")}</span>
            </button>
          </div>
        </form>

        <p className={`${trackFootnote} mt-1`}>
          {isAuthenticated ? (
            <>
              {t("track.signedInAll")} <LocaleLink href="/account/orders">{t("account.tab.orders")}</LocaleLink>
              {t("orders.guestEnd")}
            </>
          ) : (
            <>
              {t("track.haveAccount")} <LocaleLink href={`/login?returnTo=${encodeURIComponent(pathname)}`}>{t("track.signIn")}</LocaleLink>{" "}
              {t("track.toSeeOrders")}
            </>
          )}
        </p>
      </div>
    </CheckoutStateShell>
  );
}
