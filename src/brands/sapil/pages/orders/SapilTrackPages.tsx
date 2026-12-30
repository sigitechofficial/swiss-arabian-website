"use client";

import { SapilBankTransfer } from "../../components/orders/SapilBankTransfer";
import type { ReactNode } from "react";
import { CircleHelp, MessageCircle, Package } from "lucide-react";
import { useGuestOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { useGuestTracking, useTrackLookup } from "@/features/tracking/hooks/useOrderTrackingLookup";
import { useTrackRecentOrders } from "@/features/tracking/hooks/useTrackRecentOrders";
import { SapilAfterSalesRequests, SapilAfterSalesStart } from "../../components/afterSales/SapilAfterSales";
import { Breadcrumbs, Button, Field, Wrap } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { SapilLink, richText, useSapilDate, useSapilMoney } from "../../components/commerce/shared";
import { AccountPanel, HelpLinksPanel, OrderStatusPills, orderStatusPill, type HelpLink } from "../../components/account/AccountChrome";
import { FormMessage } from "../../components/account/FormCard";
import { SapilRefunds } from "../../components/orders/SapilOrderAftercare";
import { OrderSideCard, OrderStateCard, SapilOrderView, orderHeroTone } from "../../components/orders/SapilOrderView";
import { orderSteps } from "../../components/orders/orderParts";
import { readCustomerRefunds } from "@/features/orders/utils/orderRefunds";
import { customerOrderNoteText, trackingUnitCount } from "@/features/orders/utils/orderStatus";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { ReplacementForLine } from "@/features/orders/components/ReplacementForLine";
import { TrackingDetails, stoppedText, trackingStep, useDeliveryHighlight } from "../../components/orders/TrackingDetails";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";

/**
 * The tracking pages' frame, in the account pages' layout: a sand band that ends in a hairline (so
 * it stands apart from the footer), breadcrumbs, a small eyebrow and title, then the form panel and
 * a help panel beside it (below it on phones).
 */
function TrackFrame({
  lede,
  signedIn,
  signInHref,
  children,
}: {
  lede: ReactNode;
  signedIn: boolean;
  /** Where "Sign in" returns to. */
  signInHref: string;
  children: ReactNode;
}) {
  const t = useSapilCopy();
  const help: HelpLink[] = [
    signedIn
      ? { href: "/account/orders", label: "account.ordersTitle", icon: Package }
      : { href: signInHref, label: "account.trackSignInShort", icon: Package },
    { href: "/faq", label: "account.dashFaq", icon: CircleHelp },
    { href: "/pages/contact", label: "account.dashContact", icon: MessageCircle },
  ];
  return (
    <div className="flex-1 bg-sapil-sand border-b border-sapil-line-2">
      <Wrap className="pt-[20px] pb-[64px] max-900:pb-[48px]">
        <Breadcrumbs
          label={t("content.breadcrumb")}
          items={[{ label: t("account.home"), href: "/" }, { label: t("account.trackEyebrow") }]}
          LinkComponent={SapilLink}
        />
        <header className="pt-[16px] pb-[28px]">
          <p className="mb-[10px] text-[11px] font-[500] text-sapil-accent">{t("account.trackEyebrow")}</p>
          <h1 className="font-sapil-display text-[clamp(1.16rem,1.76vw,1.48rem)] leading-[1.08]">
            {t("account.trackTitle")} {t("account.trackAccent")}
          </h1>
          <p className="mt-[12px] max-w-[54ch] text-[13px] leading-[1.6] text-sapil-ink-2">{lede}</p>
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-900:grid-cols-[minmax(0,1fr)]">
          <AccountPanel id="track-form" title={t("account.trackFormTitle")}>
            <div className="px-[24px] py-[20px] max-600:px-[20px]">{children}</div>
          </AccountPanel>
          <HelpLinksPanel id="track-help" links={help} />
        </div>
      </Wrap>
    </div>
  );
}

/** `/track`: find an order by its number and the email or phone given at checkout (UAE-G716). */
export function SapilTrackLookupPage() {
  const t = useSapilCopy();
  const shop = useShopCopy();
  const { isAuthenticated, orderNumber, setOrderNumber, contact, setContact, error, submit } = useTrackLookup();
  const date = useSapilDate();
  const recent = useTrackRecentOrders();
  return (
    <TrackFrame lede={t("account.trackLedeContact")} signedIn={isAuthenticated} signInHref="/login?returnTo=%2Faccount%2Forders">
      {recent.orders.length ? (
        <nav aria-label={t("account.trackRecentTitle")} className="mb-[18px]">
          <p className="text-[13px] font-[500]">{t("account.trackRecentTitle")}</p>
          <ul className="mt-[6px] flex flex-col" role="list">
            {recent.orders.map((order) => (
              <li key={order.orderId} className="border-b border-sapil-line last:border-b-0">
                <SapilLink
                  href={`/track/${encodeURIComponent(order.orderNumber!)}`}
                  className="flex items-center justify-between gap-[12px] py-[10px] text-[14px] hover:underline"
                >
                  <span>
                    <b dir="ltr">{orderDisplayNumber(order)}</b>
                    <span className="block text-[12px] opacity-75">
                      {date(order.createdAt)} · {orderStatusPill(t, order.customerState).label}
                      {customerOrderNoteText(order.customerState, shop)}
                    </span>
                  </span>
                  <span aria-hidden="true">→</span>
                </SapilLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[14px]">
        <Field
          id="track-number"
          name="orderNumber"
          label={t("account.trackNumber")}
          placeholder={t("account.trackNumberPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          dir="ltr"
          value={orderNumber}
          onChange={(event) => setOrderNumber(event.target.value)}
          error={error === "orderNumber" ? t("account.trackErrNumber") : undefined}
        />
        <Field
          id="track-contact"
          name="contact"
          label={t("account.trackContact")}
          optional={isAuthenticated ? t("account.trackContactHint") : undefined}
          placeholder={t("account.trackContactPlaceholder")}
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          dir="ltr"
          value={contact}
          onChange={(event) => setContact(event.target.value)}
          error={error === "contact" ? t("account.trackErrContact") : undefined}
        />
        <Button type="submit" className="w-full mt-[6px]">
          {t("account.trackSubmit")}
        </Button>
      </form>
    </TrackFrame>
  );
}

/** `/track/[orderNumber]`: the order's tracker and shipments, or the token form for a guest. */
export function SapilGuestTrackingPage({ orderNumber }: { orderNumber: string }) {
  const t = useSapilCopy();
  const money = useSapilMoney();
  const date = useSapilDate();
  const tracking = useGuestTracking(orderNumber);
  const deliveryHighlight = useDeliveryHighlight();
  const { summary } = tracking;
  // Opened by a guest (email link, checkout contact or access token): returns and exchanges here
  // with the same proof, as on Swiss Arabian.
  const guestProof = tracking.guestProof;
  const afterSales = useGuestOrderAfterSales({
    orderNumber: guestProof ? (summary?.orderNumber ?? orderNumber) : "",
    proof: guestProof,
    customerState: summary?.customerState,
  });

  if (tracking.loading) return <OrderStateCard busy title={t("account.trackLookup")} />;

  if (summary) {
    const step = trackingStep(summary);
    const pill = orderStatusPill(t, summary.customerState);
    // An older backend sends no refunds here.
    const refunds = readCustomerRefunds(summary.refunds);
    return (
      <SapilOrderView
        crumbs={[{ label: t("account.home"), href: "/" }, { label: t("account.trackEyebrow"), href: "/track" }, { label: <bdi dir="ltr">{orderDisplayNumber(summary) ?? summary.orderNumber}</bdi> }]}
        tone={orderHeroTone(pill.tone)}
        eyebrow={t("account.trackEyebrow")}
        headline={
          <span dir="ltr" className="order-ref">
            {orderDisplayNumber(summary)}
          </span>
        }
        intro={
          <>
            {t("account.trackPlaced", {
              date: date(summary.createdAt),
              items: t("account.ordersItems", { count: trackingUnitCount(summary) }),
              total: money(Number(summary.total), summary.currency),
            })}
            <span className="block mt-[10px]">
              <OrderStatusPills state={summary.customerState} />
            </span>
            <ReplacementForLine
              replacementFor={summary.replacementFor}
              text={t("account.odReplacementFor", linkSlots(["order"]))}
              className="mt-[10px]"
            />
          </>
        }
        highlight={deliveryHighlight(summary) ?? undefined}
        steps={step >= 0 ? orderSteps(t, step, !summary.customerState.active) : undefined}
        stopped={step < 0 ? stoppedText(t, summary.customerState) : undefined}
        notices={
          <>
            <SapilBankTransfer transfer={summary.bankTransfer} />
            {guestProof ? <SapilAfterSalesStart state={afterSales} /> : null}
            {/* No cancelling here: the track page only follows the order (cancelling is on the account's order page). */}
            <TrackingDetails summary={summary} timeline={tracking.timeline} />
          </>
        }
        after={
          <>
            {refunds.length ? (
              <div className="mt-[20px]">
                <OrderSideCard title={t("account.odRefunds")}>
                  <SapilRefunds refunds={refunds} currency={summary.currency} />
                </OrderSideCard>
              </div>
            ) : null}
            {guestProof ? (
              <div className="mt-[20px]">
                <SapilAfterSalesRequests
                  state={afterSales}
                  source={{ mode: "guest", orderNumber: summary.orderNumber, proof: guestProof }}
                />
              </div>
            ) : null}
          </>
        }
        actions={
          <>
            {tracking.ownOrder ? (
              <Button href={`/account/orders/${encodeURIComponent(summary.orderId)}`} LinkComponent={SapilLink}>
                {t("account.trackFullOrder")}
              </Button>
            ) : (
              <Button href="/products" LinkComponent={SapilLink}>
                {t("account.odContinue")}
              </Button>
            )}
            <SapilLink href="/" className={buttonClass("link")}>
              {t("account.odBackHome")}
            </SapilLink>
          </>
        }
      />
    );
  }

  const error =
    tracking.formError === "empty"
      ? t("account.trackErrContact")
      : tracking.proofRejected
        ? t("account.trackErrContactRejected")
        : null;

  return (
    <TrackFrame
      lede={richText(t("account.trackContactFor"), { number: <b dir="ltr">{orderNumber}</b> })}
      signedIn={tracking.isAuthenticated}
      signInHref={`/login?returnTo=${encodeURIComponent(tracking.pathname)}`}
    >
      {tracking.notInAccount && !tracking.hasProof ? <FormMessage tone="ok">{t("account.trackNotInAccountContact")}</FormMessage> : null}
      <form onSubmit={tracking.lookup} noValidate className="flex flex-col gap-[14px]">
        <Field
          id="track-contact"
          name="contact"
          label={t("account.trackContact")}
          placeholder={t("account.trackContactPlaceholder")}
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          dir="ltr"
          value={tracking.contactInput}
          onChange={(event) => tracking.setContactInput(event.target.value)}
          error={error ?? undefined}
        />
        <Button type="submit" className="w-full mt-[6px]">
          {t("account.trackSubmit")}
        </Button>
      </form>
    </TrackFrame>
  );
}
