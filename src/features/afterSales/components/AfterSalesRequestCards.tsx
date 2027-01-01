"use client";

import { titleWords } from "@/lib/i18n/wordCase";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  AccountStatusPill,
  type AccountStatusTone,
} from "@/features/account/components/AccountStatus";
import { useCancelRequest } from "../hooks/useCancelRequest";
import type { ExchangeGuestProof } from "../hooks/useExchangeMoney";
import type {
  StorefrontExchangeSummaryView,
  StorefrontReturnSummaryView,
} from "../types/afterSales";
import { ExchangeMoneyPanel } from "./ExchangeMoneyPanel";
import { afterSalesOptionLabel, afterSalesStatusLabel } from "../utils/eligibility";
import { useRequestDate } from "../hooks/useRequestDate";
import { requestCardFacts, requestCardItems } from "../utils/requestCard";
import { requestProgress } from "../utils/requestProgress";
import { requestUnitCount } from "../utils/requestUnits";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";
import { orderStepLine, orderStepRail } from "@/styles/accountChrome";
import { tapArea } from "@/styles/tapArea";

function statusTone(status: string): AccountStatusTone {
  switch (status?.toUpperCase()) {
    case "APPROVED":
    case "REFUNDED":
    case "COMPLETED":
      return "success";
    case "REJECTED":
      return "danger";
    case "REQUESTED":
    case "PENDING_REVIEW":
      return "warning";
    default:
      return "muted";
  }
}

/** Requested → … → refunded / completed. Phones name only the current step, as on the order's own line. */
function ProgressLine({ request }: { request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView }) {
  const t = useShopCopy();
  const steps = requestProgress(request);
  if (!steps) return null;
  return (
    <ol className="relative m-0 mt-4 flex list-none items-start p-0 max-[599px]:pb-6" aria-label={t("afterSales.flow.progressLabel")}>
      {steps.map((step, index) => (
        <li key={step.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center" aria-current={step.state === "current" ? "step" : undefined}>
          <div className={orderStepRail} aria-hidden="true">
            <span className={orderStepLine} data-on={step.state !== "next"} data-edge={index === 0} />
            <span
              className="grid size-5 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-white data-[state=current]:border-copper data-[state=current]:bg-copper data-[state=done]:border-copper data-[state=done]:text-copper"
              data-state={step.state}
            >
              {step.state === "done" ? <Check size={11} strokeWidth={2.4} /> : null}
            </span>
            <span className={orderStepLine} data-on={step.state === "done"} data-edge={index === steps.length - 1} />
          </div>
          <span
            className="text-caption leading-tight text-sa-muted data-[state=current]:font-semibold data-[state=current]:text-sa-primary max-[599px]:not-data-[state=current]:sr-only max-[599px]:data-[state=current]:absolute max-[599px]:data-[state=current]:inset-x-0 max-[599px]:data-[state=current]:bottom-0"
            data-state={step.state}
          >
            {t(step.label)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function CancelRequest({
  request,
  guest,
}: {
  request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  const cancel = useCancelRequest(request, guest);
  const link = `${tapArea} cursor-pointer border-0 bg-transparent p-0 text-label font-semibold text-terra hover:underline disabled:opacity-60`;
  return (
    <>
      {cancel.error ? (
        <p role="alert" className="mt-3 text-label leading-relaxed text-red-700">
          {cancel.error}
        </p>
      ) : null}
      {!cancel.offered ? null : cancel.asking ? (
        <div role="group" aria-label={t("afterSales.cancel.confirm")} className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-label">
          <span className="font-semibold text-sa-primary">{t("afterSales.cancel.confirm")}</span>
          <button type="button" className={link} onClick={cancel.confirm} disabled={cancel.cancelling}>
            {cancel.cancelling ? t("orders.cancel.cancelling") : t("afterSales.cancel.yes")}
          </button>
          <button type="button" className={link} onClick={cancel.keep} disabled={cancel.cancelling}>
            {t("afterSales.cancel.keep")}
          </button>
        </div>
      ) : (
        <button type="button" className={`${link} mt-3`} onClick={cancel.ask}>
          {t("afterSales.cancel.button")}
        </button>
      )}
    </>
  );
}

/** What both kinds of request show: number, status, items and what there is to tell. `children`: an exchange's money. */
function RequestCard({
  request,
  number,
  about,
  guest,
  children,
}: {
  request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView;
  number: string;
  /** Why it was asked and what for. */
  about: string;
  /** The order's proof, on the tracking page. */
  guest?: ExchangeGuestProof;
  children?: ReactNode;
}) {
  const t = useShopCopy();
  const formatDate = useRequestDate();
  const order = orderDisplayNumber(request);
  const items = requestCardItems(request, t);
  const facts = requestCardFacts(request, t);
  return (
    <article className="rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-5 max-[599px]:p-4 in-[[data-in-panel]]:bg-section-soft in-[[data-in-panel]]:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-body-sm font-semibold text-sa-primary">
            {number}
          </p>
          <p className="mt-1 text-label text-sa-muted">
            {/* A guest has no account page for the order, and is already on it. */}
            {guest ? null : order ? (
              <>
                <LocaleLink
                  href={`/account/orders/${request.orderId}`}
                  // Kept apart in Arabic: beside the number, the date's day moved to its other side.
                  dir="ltr"
                  className={`${tapArea} font-medium text-terra hover:underline`}
                >
                  {order}
                </LocaleLink>
                {" · "}
              </>
            ) : (
              `${t("account.orderLabel")} · `
            )}
            {request.createdAt ? `${formatDate(request.createdAt)} · ` : ""}
            {t("account.itemCount", { count: requestUnitCount(request) })}
          </p>
        </div>
        <AccountStatusPill
          label={afterSalesStatusLabel(request.status, t)}
          tone={statusTone(request.status)}
        />
      </div>
      <ProgressLine request={request} />
      {request.latestStatusMessage ? (
        <p className="mt-3 text-label leading-relaxed text-sa-primary">
          {request.latestStatusMessage}
        </p>
      ) : null}
      {facts.length > 0 ? (
        <dl className="mt-2 flex flex-col gap-1 text-label">
          {facts.map((fact) => (
            <div key={fact.key} className="flex flex-wrap gap-x-2">
              <dt className="text-sa-muted">{fact.label}</dt>
              <dd
                dir={fact.code ? "ltr" : undefined}
                className="m-0 min-w-0 font-semibold text-sa-primary [overflow-wrap:anywhere]"
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
      <div className="mt-3 border-t border-sa-border pt-3 text-label text-sa-muted">
        {items.length > 0 ? (
          <ul className="m-0 mb-2 flex list-none flex-col gap-2 p-0">
            {items.map((line) => (
              <li key={line.key}>
                <span className="block font-semibold text-sa-primary">{titleWords(line.name)}</span>
                {line.detail}
              </li>
            ))}
          </ul>
        ) : null}
        <p>{about}</p>
        {request.customerNote ? (
          <p className="mt-1 [overflow-wrap:anywhere]">
            {t("afterSales.note", { note: request.customerNote })}
          </p>
        ) : null}
        <CancelRequest request={request} guest={guest} />
      </div>
    </article>
  );
}

/** A return request. `guest`: the order's proof, on the tracking page. */
export function ReturnRequestCard({
  item,
  guest,
}: {
  item: StorefrontReturnSummaryView;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  return (
    <RequestCard
      request={item}
      number={item.returnNumber}
      guest={guest}
      about={`${afterSalesOptionLabel("returnReason", item.reasonCode, t)} · ${afterSalesOptionLabel("returnResolution", item.requestedResolution, t)}`}
    />
  );
}

/** An exchange request, with its price difference. `guest`: the order's proof, on the tracking page. */
export function ExchangeRequestCard({
  item,
  guest,
}: {
  item: StorefrontExchangeSummaryView;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  return (
    <RequestCard
      request={item}
      number={item.exchangeNumber}
      guest={guest}
      about={`${afterSalesOptionLabel("exchangeReason", item.reasonCode, t)} · ${afterSalesOptionLabel("exchangeType", item.exchangeType, t)}`}
    >
      <ExchangeMoneyPanel
        exchangeRequestId={item.exchangeRequestId}
        money={item.money}
        guest={guest}
      />
      {!guest && item.replacementOrderId ? (
        <LocaleLink
          href={`/account/orders/${item.replacementOrderId}`}
          className={`${tapArea} mt-3 inline-block text-label font-semibold text-terra hover:underline`}
        >
          {t("afterSales.viewReplacement")}
        </LocaleLink>
      ) : null}
    </RequestCard>
  );
}
