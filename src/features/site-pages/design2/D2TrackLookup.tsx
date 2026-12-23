"use client";

import { ForwardArrow } from "@/components/ui/ForwardArrow";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import {
  customerOrderStatusDisplay,
  formatOrderDate,
} from "@/features/orders/utils/orderStatus";
import { useTrackLookup } from "@/features/tracking/hooks/useOrderTrackingLookup";
import { useTrackRecentOrders } from "@/features/tracking/hooks/useTrackRecentOrders";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";

const field =
  "h-12.5 w-full rounded-[10px] border border-d2-line-strong bg-white px-4 text-body-lg font-normal text-d2-espresso placeholder:text-d2-placeholder";
const label = "flex flex-col gap-1.5 text-body-sm leading-5.5 font-medium";

/**
 * Track your order, Design 2: the same lookup as Design 1 (order number with the checkout email or
 * phone, the signed-in shopper's recent orders, the errors and the sign-in note), in a card under
 * the photo banner.
 */
export function D2TrackLookup() {
  const {
    isAuthenticated,
    orderNumber,
    setOrderNumber,
    contact,
    setContact,
    error: errorKind,
    submit,
  } = useTrackLookup();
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
    <section className="d2-gutter">
      <div className="relative -mt-7 flex flex-col gap-6 d2-card px-5 py-6 md:-mt-14 md:p-8">
        {recent.orders.length ? (
          <div
            aria-labelledby="d2-track-recent"
            className="flex flex-col gap-2 border-b border-d2-line pb-5"
          >
            <h2
              id="d2-track-recent"
              className="text-title-sm leading-6.5 font-medium"
            >
              {t("track.recentOrders")}
            </h2>
            <ul
              className="m-0 list-none divide-y divide-d2-line p-0"
              role="list"
            >
              {recent.orders.map((order) => (
                <li key={order.orderId}>
                  <LocaleLink
                    href={`/track/${encodeURIComponent(order.orderNumber!)}`}
                    className="flex items-center justify-between gap-3 py-3 text-body text-d2-espresso no-underline hover:text-d2-copper"
                  >
                    <span>
                      <bdi className="font-semibold">
                        {orderDisplayNumber(order)}
                      </bdi>
                      <span className="block text-label text-d2-cocoa">
                        {formatOrderDate(order.createdAt, { locale, timeZone })}{" "}
                        ·{" "}
                        {
                          customerOrderStatusDisplay(order.customerState, t)
                            .label
                        }
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-d2-copper">
                      <ForwardArrow />
                    </span>
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <form
          className="flex flex-wrap items-end gap-x-6 gap-y-5"
          onSubmit={submit}
          noValidate
        >
          {error ? (
            <p
              className="w-full text-body text-[var(--field-invalid)]"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          <div className="flex-[1_1_280px]">
            <label className={label}>
              {t("track.orderNumber")}
              <input
                className={field}
                type="text"
                name="orderNumber"
                autoComplete="off"
                spellCheck={false}
                placeholder={t("track.orderNumberPlaceholder")}
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
              />
            </label>
          </div>
          <div className="flex-[1_1_280px]">
            <label className={label}>
              <span>
                {t("track.contact")}
                {isAuthenticated ? (
                  <span className="ms-1 font-normal text-d2-cocoa">
                    {t("track.contactOwnHint")}
                  </span>
                ) : null}
              </span>
              <input
                className={field}
                type="text"
                name="contact"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                dir="ltr"
                placeholder={t("track.contactPlaceholder")}
                value={contact}
                onChange={(event) => setContact(event.target.value)}
              />
            </label>
          </div>
          <button className="d2-btn d2-btn-primary min-h-12.5" type="submit">
            {t("track.trackOrder")}
          </button>
        </form>

        <p className="text-body-lg leading-6.75 text-d2-cocoa [&_a]:text-d2-copper [&_a]:underline [&_a]:underline-offset-2">
          {t("track.numberInConfirmation")}{" "}
          {isAuthenticated ? (
            <>
              {t("track.allOrdersIn")}{" "}
              <LocaleLink href="/account/orders">
                {t("account.tab.orders")}
              </LocaleLink>
              {t("orders.guestEnd")}
            </>
          ) : (
            <>
              {t("track.haveAccount")}{" "}
              <LocaleLink href="/login?returnTo=%2Faccount%2Forders">
                {t("track.signIn")}
              </LocaleLink>{" "}
              {t("track.toSeeAllOrders")}
            </>
          )}
        </p>
      </div>
    </section>
  );
}
