"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { checkoutEyebrow, pageTitle } from "@/styles/shopChrome";
import {
  cbox,
  cboxBody,
  checkoutCta,
  checkoutError,
  checkoutLegal,
  checkoutNote,
  fldFull,
  fldHint,
} from "@/styles/checkoutChrome";
import { useTrackLookup } from "../hooks/useOrderTrackingLookup";
import { useTrackRecentOrders } from "../hooks/useTrackRecentOrders";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { formatOrderDate, orderStatusDisplay } from "@/features/orders/utils/orderStatus";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { ForwardArrow } from "@/components/ui/ForwardArrow";

/**
 * `/track`: find an order by its number and the email or phone given at checkout (UAE-G716).
 * A signed-in shopper sees their recent orders first.
 */
export function TrackLookupView() {
  const { isAuthenticated, orderNumber, setOrderNumber, contact, setContact, error: errorKind, submit } = useTrackLookup();
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const recent = useTrackRecentOrders();
  const error =
    errorKind === "orderNumber"
      ? t("track.errOrderNumber")
      : errorKind === "contact"
        ? t("track.errContact")
        : null;

  return (
    <CheckoutStateShell current={t("track.trackOrder")}>
      <div className="mx-auto w-full max-w-md pb-16">
        <header className="text-center">
          <p className={checkoutEyebrow}>{t("track.eyebrow")}</p>
          <h1 className={pageTitle}>{t("track.title")}</h1>
          <p className={checkoutNote}>
            {t("track.lookupIntroContact")}
          </p>
        </header>

        {recent.orders.length ? (
          <section className={`${cbox} mb-5`} aria-labelledby="track-recent-title">
            <div className={cboxBody}>
              <h2 id="track-recent-title" className="text-body font-semibold">
                {t("track.recentOrders")}
              </h2>
              <ul className="mt-2 divide-y divide-[var(--line)]" role="list">
                {recent.orders.map((order) => (
                  <li key={order.orderId}>
                    <LocaleLink
                      href={`/track/${encodeURIComponent(order.orderNumber!)}`}
                      className="flex items-center justify-between gap-3 py-3 text-body-sm hover:underline"
                    >
                      <span>
                        <span className="font-semibold" dir="ltr">
                          {orderDisplayNumber(order)}
                        </span>
                        <span className="block text-label opacity-75">
                          {formatOrderDate(order.createdAt, { locale, timeZone })} ·{" "}
                          {orderStatusDisplay(order.status, t).label}
                        </span>
                      </span>
                      <span aria-hidden="true"><ForwardArrow /></span>
                    </LocaleLink>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        <form className={cbox} onSubmit={submit} noValidate>
          <div className={cboxBody}>
            {error ? (
              <p className={checkoutError} role="alert">
                {error}
              </p>
            ) : null}
            <label className={fldFull}>
              <span>{t("track.orderNumber")}</span>
              <input
                type="text"
                name="orderNumber"
                autoComplete="off"
                spellCheck={false}
                placeholder={t("track.orderNumberPlaceholder")}
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
              />
            </label>
            <label className={fldFull}>
              <span>
                {t("track.contact")}
                {isAuthenticated ? <span className={fldHint}>{t("track.contactOwnHint")}</span> : null}
              </span>
              <input
                type="text"
                name="contact"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                dir="ltr"
                placeholder={t("track.contactPlaceholder")}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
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
              {t("track.allOrdersIn")} <LocaleLink href="/account/orders">{t("account.tab.orders")}</LocaleLink>
              {t("orders.guestEnd")}
            </>
          ) : (
            <>
              {t("track.haveAccount")} <LocaleLink href="/login?returnTo=%2Faccount%2Forders">{t("track.signIn")}</LocaleLink>{" "}
              {t("track.toSeeAllOrders")}
            </>
          )}
        </p>
      </div>
    </CheckoutStateShell>
  );
}
