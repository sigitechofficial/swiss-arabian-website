"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { linkSlots, TextWithLinks } from "@/lib/i18n/TextWithLinks";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatOrderDate } from "@/features/orders/utils/orderStatus";
import {
  checkoutCta,
  checkoutCtaGhost,
  ocActions,
  ocBadge,
  ocBadgeMark,
  ocBadgeRing,
  ocBadgeSuccess,
  ocHero,
  ocHeroIntro,
  ocMetaStacked,
  ocMetaSubscription,
} from "@/styles/checkoutChrome";
import { ocEm, ocEyebrow, ocTitle } from "@/styles/shopChrome";
import { subscriptionCheckoutOrderPresentation } from "../utils/subscriptionMonthlyTracker";
import { formatMoney } from "@/lib/format/money";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import { ForwardArrow } from "@/components/ui/ForwardArrow";

type Props = {
  planName: string;
  currencyCode: string;
  monthlyTotal: string;
  /** What the next payment charges (a discount code's boxes cost less); the monthly total when unknown. */
  nextChargeAmount?: string | null;
  nextBillingAt: string | null;
  subscriptionId: string;
  orderState?: "CONFIRMED" | "PENDING" | "NONE" | null;
  orderNumber?: string | null;
  orderId?: string | null;
  orderStatus?: string | null;
  fulfillmentStatus?: string | null;
  shipmentStatus?: string | null;
};

export function SubscriptionCheckoutSuccess({
  planName,
  currencyCode,
  monthlyTotal,
  nextChargeAmount,
  nextBillingAt,
  subscriptionId,
  orderState,
  orderNumber,
  orderId,
  orderStatus,
  fulfillmentStatus,
  shipmentStatus,
}: Props) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const order = subscriptionCheckoutOrderPresentation(
    {
      orderState,
      orderId,
      orderNumber,
      orderStatus,
      fulfillmentStatus,
      shipmentStatus,
    },
    t,
  );
  const billingLabel = nextBillingAt
    ? formatOrderDate(nextBillingAt, { long: true, timeZone, locale })
    : t("subs.success.notScheduled");

  return (
    <section className={ocHero} aria-labelledby="subscription-success-heading">
      <span className={`${ocBadge} ${ocBadgeSuccess}`} aria-hidden="true">
        <svg viewBox="0 0 52 52" fill="none">
          <circle className={ocBadgeRing} cx="26" cy="26" r="24" />
          <path className={ocBadgeMark} d="M15 27l7.5 7.5L37 19" />
        </svg>
      </span>
      <p className={ocEyebrow}>{t("subs.success.eyebrow")}</p>
      <h1 className={ocTitle} id="subscription-success-heading">
        <TextWithLinks
          text={t("subs.success.title", linkSlots(["activated"]))}
          links={{ activated: <em className={ocEm}>{t("subs.success.titleEm")}</em> }}
        />
      </h1>
      <p className={ocHeroIntro}>
        {t("subs.success.nextSteps")}
      </p>
      <dl className={ocMetaSubscription}>
        <div>
          <dt>{t("subs.success.plan")}</dt>
          <dd>{planName}</dd>
        </div>
        <div>
          <dt>{t("subs.detail.monthlyTotal")}</dt>
          <dd dir="ltr">{formatMoney(monthlyTotal, currencyCode)}</dd>
        </div>
        {/* U10: four equal items (the shared grid has four columns), so no row is left half empty. */}
        <div>
          <dt>{t("subs.success.firstOrder")}</dt>
          <dd className={ocMetaStacked}>
            {order.trackHref ? <bdi dir="ltr">{order.orderLabel}</bdi> : order.orderLabel}
            {order.fulfillmentLabel ? <span className="text-label font-normal">{order.fulfillmentLabel}</span> : null}
          </dd>
        </div>
        <div>
          <dt>{t("subs.success.nextPayment")}</dt>
          <dd>
            {billingLabel}
            {nextBillingAt ? <span className="mt-1 block text-label font-normal" dir="ltr">{formatMoney(nextChargeAmount || monthlyTotal, currencyCode)}</span> : null}
          </dd>
        </div>
      </dl>
      <div className={ocActions}>
        <LocaleLink className={checkoutCta} href={`/account/subscription/${encodeURIComponent(subscriptionId)}`}>
          <span>{t("subs.success.view")}</span>
          <b aria-hidden="true"><ForwardArrow /></b>
        </LocaleLink>
        {order.trackHref ? (
          <LocaleLink className={checkoutCtaGhost} href={order.trackHref}>
            <span>{t("subs.success.trackFirst")}</span>
          </LocaleLink>
        ) : null}
      </div>
    </section>
  );
}
