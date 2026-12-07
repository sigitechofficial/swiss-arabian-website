"use client";

import type { ReactNode } from "react";
import { ChevronRight, CircleHelp, MessageCircle, Package, type LucideIcon } from "lucide-react";
import { useGuestOrderAfterSales } from "@/features/afterSales/hooks/useOrderAfterSales";
import { useGuestTracking, useTrackLookup } from "@/features/tracking/hooks/useOrderTrackingLookup";
import { SapilAfterSalesRequests, SapilAfterSalesStart } from "../../components/afterSales/SapilAfterSales";
import { Breadcrumbs, Button, Field, Wrap } from "../../ui";
import { buttonClass } from "../../ui/Button";
import { useSapilCopy } from "../../i18n/SapilCopy";
import type { SapilCopyKey } from "../../i18n/catalog";
import { SapilLink, richText, useSapilDate, useSapilMoney } from "../../components/commerce/shared";
import { AccountPanel, StatusPill, statusText } from "../../components/account/AccountChrome";
import { FormMessage } from "../../components/account/FormCard";
import { OrderStateCard, SapilOrderView } from "../../components/orders/SapilOrderView";
import { orderSteps } from "../../components/orders/orderParts";
import { trackingUnitCount } from "@/features/orders/utils/orderStatus";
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
  const help: Array<{ href: string; label: SapilCopyKey; icon: LucideIcon }> = [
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
          <p className="mb-[10px] text-[11px] font-[600] uppercase tracking-[.18em] text-sapil-accent">{t("account.trackEyebrow")}</p>
          <h1 className="font-sapil-display text-[clamp(1.45rem,2.2vw,1.85rem)] leading-[1.08] tracking-[-0.015em]">
            {t("account.trackTitle")} {t("account.trackAccent")}
          </h1>
          <p className="mt-[12px] max-w-[54ch] text-[13px] leading-[1.6] text-sapil-ink-2">{lede}</p>
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,340px)] items-start gap-[clamp(20px,3vw,32px)] max-900:grid-cols-[minmax(0,1fr)]">
          <AccountPanel id="track-form" title={t("account.trackFormTitle")}>
            <div className="px-[24px] py-[20px] max-600:px-[20px]">{children}</div>
          </AccountPanel>
          <AccountPanel id="track-help" title={t("account.dashHelp")}>
            <ul className="list-none [&_li+li]:border-t [&_li+li]:border-sapil-line">
              {help.map(({ href, label, icon: Icon }) => (
                <li key={label}>
                  <SapilLink
                    href={href}
                    className="flex items-center gap-[12px] px-[24px] py-[14px] text-[13px] font-[500] [transition:background-color_.2s] hover:bg-sapil-paper max-600:px-[20px]"
                  >
                    <Icon size={17} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-sapil-accent" />
                    {t(label)}
                    <ChevronRight size={15} aria-hidden="true" className="ms-auto shrink-0 text-[rgba(30,27,24,.3)] rtl:rotate-180" />
                  </SapilLink>
                </li>
              ))}
            </ul>
            <p className="border-t border-sapil-line bg-sapil-paper px-[24px] py-[16px] text-[12px] leading-[1.6] text-sapil-ink-2 max-600:px-[20px]">
              {t("account.dashHelpBody")}
            </p>
          </AccountPanel>
        </div>
      </Wrap>
    </div>
  );
}

/** `/track`: find an order by number + tracking token. */
export function SapilTrackLookupPage() {
  const t = useSapilCopy();
  const { isAuthenticated, orderNumber, setOrderNumber, token, setToken, error, submit } = useTrackLookup();
  return (
    <TrackFrame lede={t("account.trackLede")} signedIn={isAuthenticated} signInHref="/login?returnTo=%2Faccount%2Forders">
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
          id="track-token"
          name="token"
          label={t("account.trackToken")}
          optional={isAuthenticated ? t("account.trackTokenHint") : undefined}
          placeholder={t("account.trackTokenPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          dir="ltr"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          error={error === "token" ? t("account.trackErrToken") : undefined}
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
  // Opened with the order's access token (a guest): returns and exchanges here, as on Swiss Arabian.
  const guestToken = tracking.viaGuestToken && tracking.token ? tracking.token : "";
  const afterSales = useGuestOrderAfterSales({
    orderNumber: guestToken ? (summary?.orderNumber ?? orderNumber) : "",
    orderAccessToken: guestToken,
    status: summary?.status ?? "",
    fulfillmentStatus: summary?.fulfillmentStatus,
  });

  if (tracking.loading) return <OrderStateCard busy title={t("account.trackLookup")} />;

  if (summary) {
    const step = trackingStep(summary);
    const status = statusText(t, summary.status);
    return (
      <SapilOrderView
        crumbs={[{ label: t("account.home"), href: "/" }, { label: t("account.trackEyebrow"), href: "/track" }, { label: orderDisplayNumber(summary) ?? summary.orderNumber }]}
        tone={summary.status === "CANCELLED" || summary.status === "FAILED" ? "failed" : step >= 4 ? "ok" : "info"}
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
              <StatusPill status={summary.status} label={status} />
            </span>
          </>
        }
        highlight={deliveryHighlight(summary) ?? undefined}
        steps={step >= 0 ? orderSteps(t, step) : undefined}
        stopped={step < 0 ? stoppedText(t, summary.customerState) : undefined}
        notices={
          <>
            {guestToken ? <SapilAfterSalesStart state={afterSales} /> : null}
            <TrackingDetails summary={summary} timeline={tracking.timeline} />
          </>
        }
        after={
          guestToken ? (
            <div className="mt-[20px]">
              <SapilAfterSalesRequests
                state={afterSales}
                source={{ mode: "guest", orderNumber: summary.orderNumber, orderAccessToken: guestToken }}
              />
            </div>
          ) : null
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
      ? t("account.trackErrToken")
      : tracking.formError === "isOrderNumber"
        ? t("account.trackErrIsNumber")
        : tracking.tokenRejected
          ? t("account.trackErrRejected")
          : null;

  return (
    <TrackFrame
      lede={richText(t("account.trackTokenFor"), { number: <b dir="ltr">{orderNumber}</b> })}
      signedIn={tracking.isAuthenticated}
      signInHref={`/login?returnTo=${encodeURIComponent(tracking.pathname)}`}
    >
      {tracking.notInAccount && !tracking.token ? <FormMessage tone="ok">{t("account.trackNotInAccount")}</FormMessage> : null}
      <form onSubmit={tracking.lookup} noValidate className="flex flex-col gap-[14px]">
        <Field
          id="track-token"
          name="token"
          label={t("account.trackToken")}
          placeholder={t("account.trackTokenPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          dir="ltr"
          value={tracking.tokenInput}
          onChange={(event) => tracking.setTokenInput(event.target.value)}
          error={error ?? undefined}
        />
        <Button type="submit" className="w-full mt-[6px]">
          {t("account.trackSubmit")}
        </Button>
      </form>
    </TrackFrame>
  );
}
