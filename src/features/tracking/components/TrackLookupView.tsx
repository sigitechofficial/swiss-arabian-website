"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { checkoutCta, checkoutError, fldFull, fldHint } from "@/styles/checkoutChrome";
import {
  trackBadge,
  trackCard,
  trackCardBody,
  trackColumn,
  trackEyebrow,
  trackFootnote,
  trackHeader,
  trackIntro,
  trackTitle,
} from "@/styles/trackChrome";
import { PackageSearch } from "lucide-react";
import { useTrackLookup } from "../hooks/useOrderTrackingLookup";
import { useTrackRecentOrders } from "../hooks/useTrackRecentOrders";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { customerOrderStatusDisplay, formatOrderDate } from "@/features/orders/utils/orderStatus";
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
      <div className={trackColumn}>
        <header className={trackHeader}>
          <span className={trackBadge} aria-hidden="true">
            <PackageSearch strokeWidth={1.5} />
          </span>
          <p className={trackEyebrow}>{t("track.eyebrow")}</p>
          <h1 className={trackTitle}>{t("track.title")}</h1>
          <p className={trackIntro}>{t("track.lookupIntroContact")}</p>
        </header>

        {recent.orders.length ? (
          <section className={trackCard} aria-labelledby="track-recent-title">
            <div className={trackCardBody}>
              <h2 id="track-recent-title" className="text-body font-semibold">
                {t("track.recentOrders")}
              </h2>
              <ul className="m-0 list-none divide-y divide-[var(--line)]" role="list">
                {recent.orders.map((order) => (
                  <li key={order.orderId}>
                    <LocaleLink
                      href={`/track/${encodeURIComponent(order.orderNumber!)}`}
                      className="flex items-center justify-between gap-3 py-3 text-body-sm hover:underline"
                    >
                      <span>
                        <bdi className="font-semibold">{orderDisplayNumber(order)}</bdi>
                        <span className="block text-label text-[var(--ink-2)]">
                          {formatOrderDate(order.createdAt, { locale, timeZone })} ·{" "}
                          {customerOrderStatusDisplay(order.customerState, t).label}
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

        <form className={trackCard} onSubmit={submit} noValidate>
          <div className={trackCardBody}>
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

        <p className={`${trackFootnote} mt-1`}>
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
