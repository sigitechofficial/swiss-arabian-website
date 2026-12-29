"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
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
  trackNumberTitle,
  trackResultColumn,
  trackTitle,
} from "@/styles/trackChrome";
import { accountPanel, accountPanelBody, accountPanelHead, accountPanelTitle } from "@/styles/accountChrome";
import { PackageSearch } from "lucide-react";
import { AfterSalesRequestsPanel, AfterSalesStart } from "@/features/afterSales/components/OrderAfterSalesPanels";
import { useGuestOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { useGuestTracking } from "../hooks/useOrderTrackingLookup";
import { OrderTrackingPanel } from "./OrderTrackingPanel";
import { GuestCancelBlock } from "./GuestCancelBlock";
import { BankTransferDetails } from "@/features/orders/components/BankTransferDetails";
import { StopOrderBlock } from "@/features/orders/components/StopOrderBlock";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { ForwardArrow } from "@/components/ui/ForwardArrow";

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
    summaryUpdatedAt,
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
        <div className={trackResultColumn}>
          <header className={trackHeader}>
            <p className={trackEyebrow}>{t("track.eyebrow")}</p>
            <h1 className={trackNumberTitle}>
              <bdi>{orderDisplayNumber(summary)}</bdi>
            </h1>
            <p className={trackIntro}>
              {t("orders.placedOn", { date: formatOrderDate(summary.createdAt, { long: true, locale, timeZone }) })} ·{" "}
              {t("account.itemCount", { count: units })} ·{" "}
              {formatMoney(Number(summary.total), summary.currency)}
            </p>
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

          {guestProof ? <GuestCancelBlock summary={summary} proof={guestProof} fetchedAt={summaryUpdatedAt} /> : null}

          {guestProof ? (
            <StopOrderBlock
              target={{ orderNumber: summary.orderNumber, proof: guestProof }}
              stopRequest={summary.stopRequest}
            />
          ) : null}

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

          <OrderTrackingPanel summary={summary} timeline={timeline} />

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
                <b aria-hidden="true"><ForwardArrow /></b>
              </LocaleLink>
            ) : (
              <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href="/products">
                <span>{t("track.continueShopping")}</span>
                <b aria-hidden="true"><ForwardArrow /></b>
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
      <div className={trackColumn}>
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
              <b aria-hidden="true"><ForwardArrow /></b>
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
