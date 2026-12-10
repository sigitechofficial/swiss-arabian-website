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
import { formatOrderDate, orderStatusDisplay, trackingUnitCount } from "@/features/orders/utils/orderStatus";
import { checkoutEyebrow, pageTitle } from "@/styles/shopChrome";
import {
  cbox,
  cboxBody,
  checkoutCta,
  checkoutCtaInline,
  checkoutDoneActions,
  checkoutError,
  checkoutLegal,
  checkoutLink,
  checkoutNote,
  fldFull,
} from "@/styles/checkoutChrome";
import { AfterSalesRequestsPanel, AfterSalesStart } from "@/features/afterSales/components/OrderAfterSalesPanels";
import { useGuestOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { useGuestTracking } from "../hooks/useOrderTrackingLookup";
import { OrderTrackingPanel } from "./OrderTrackingPanel";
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
    status: summary?.status ?? "",
    fulfillmentStatus: summary?.fulfillmentStatus,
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
    const { label, tone } = orderStatusDisplay(summary.status, t);
    const units = trackingUnitCount(summary);
    return (
      <CheckoutStateShell current={t("track.trackOrder")}>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pb-16">
          <header className="text-center">
            <p className={checkoutEyebrow}>{t("track.eyebrow")}</p>
            <h1 className={pageTitle}>{orderDisplayNumber(summary)}</h1>
            <p className={checkoutNote}>
              {t("orders.placedOn", { date: formatOrderDate(summary.createdAt, { long: true, locale, timeZone }) })} ·{" "}
              {t("account.itemCount", { count: units })} ·{" "}
              {formatMoney(Number(summary.total), summary.currency)}
            </p>
            <div className="mt-3 flex justify-center">
              <AccountStatusPill label={label} tone={tone} />
            </div>
            {guestProof ? (
              <div className="mt-5 flex justify-center">
                <AfterSalesStart state={afterSales} align="center" />
              </div>
            ) : null}
          </header>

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
      <div className="mx-auto w-full max-w-md pb-16">
        <header className="text-center">
          <p className={checkoutEyebrow}>{t("track.eyebrow")}</p>
          <h1 className={pageTitle}>{t("track.title")}</h1>
          <p className={checkoutNote}>
            {t("track.enterContactFor")}{" "}
            <span className="font-mono text-sa-primary">{orderNumber}</span>
            {t("orders.guestEnd")}
          </p>
        </header>

        {notInAccount && !hasProof ? (
          <p className={`${checkoutNote} mb-4 text-center`}>
            {t("track.notInAccountContact")}
          </p>
        ) : null}

        <form className={cbox} onSubmit={lookup} noValidate>
          <div className={cboxBody}>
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

        <p className={`${checkoutLegal} mt-4`}>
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
