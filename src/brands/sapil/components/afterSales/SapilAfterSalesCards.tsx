"use client";

import { useFailureToast } from "@/components/ui/Toaster";
import { useCancelRequest } from "@/features/afterSales/hooks/useCancelRequest";
import { useExchangeMoney, type ExchangeGuestProof } from "@/features/afterSales/hooks/useExchangeMoney";
import { useRequestDate } from "@/features/afterSales/hooks/useRequestDate";
import type {
  ExchangeMoneyView,
  StorefrontExchangeSummaryView,
  StorefrontReturnSummaryView,
} from "@/features/afterSales/types/afterSales";
import { afterSalesOptionLabel, afterSalesStatusLabel } from "@/features/afterSales/utils/eligibility";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button, cx } from "../../ui";
import { StatusPill } from "../account/AccountChrome";
import { SapilLink } from "../shared/SapilLink";
import { requestCardFacts, requestCardItems } from "@/features/afterSales/utils/requestCard";
import { requestProgress } from "@/features/afterSales/utils/requestProgress";
import { requestUnitCount } from "@/features/afterSales/utils/requestUnits";
import { orderDisplayNumber } from "@/features/orders/utils/orderDisplayNumber";

const CARD = "rounded-[20px] bg-sapil-white p-[20px] max-600:p-[16px]";
const LINK = "font-[600] text-sapil-accent underline underline-offset-[3px]";

/** The exchange's money: pay the price difference, or the status of a difference refund (shared useExchangeMoney). */
function SapilExchangeMoney({
  exchangeRequestId,
  money,
  guest,
}: {
  exchangeRequestId: string;
  money: ExchangeMoneyView | null | undefined;
  guest?: ExchangeGuestProof;
}) {
  const view = useExchangeMoney({ exchangeRequestId, money, guest });
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(view?.error, { inline: true });
  if (!view) return null;
  return (
    <div data-sapil="exchange-money" data-action={view.action} className="mt-[14px] rounded-[16px] bg-sapil-paper p-[14px] text-[14px]">
      <p className="font-[600]">
        {view.title}
        {view.amount ? <span dir="ltr">{` ${view.amount}`}</span> : null}
      </p>
      <p role={view.confirming ? "status" : undefined} className="mt-[4px] leading-[1.5] text-sapil-ink-2">
        {view.body}
      </p>
      {view.offerNote ? <p className="mt-[4px] leading-[1.5] text-sapil-ink-2">{view.offerNote}</p> : null}
      {view.unconfirmedNote ? (
        <p role="status" className="mt-[4px] leading-[1.5] text-sapil-ink-2">
          {view.unconfirmedNote}
        </p>
      ) : null}
      {view.error ? (
        <p role="alert" className="mt-[4px] leading-[1.5] text-sapil-sale">
          {view.error}
        </p>
      ) : null}
      {view.canPay ? (
        <Button onClick={view.pay} disabled={view.opening} className={cx("mt-[10px] !h-[44px] !px-[18px] !text-[14px]", view.opening && "opacity-60 cursor-wait")}>
          {view.payLabel}
        </Button>
      ) : null}
    </div>
  );
}

function CardHead({
  number,
  status,
  meta,
}: {
  number: string;
  status: string;
  meta: React.ReactNode;
}) {
  const t = useShopCopy();
  return (
    <div className="flex flex-wrap items-start justify-between gap-[12px]">
      <div className="min-w-0">
        <b className="block font-[700] text-[16px]" dir="ltr">
          {number}
        </b>
        <p className="text-[14px] text-sapil-ink-2 mt-[2px]">{meta}</p>
      </div>
      <StatusPill status={status} label={afterSalesStatusLabel(status, t)} />
    </div>
  );
}

function OrderMeta({ orderId, orderNumber, createdAt, itemCount }: { orderId?: string; orderNumber?: string | null; createdAt?: string | null; itemCount: number }) {
  const t = useShopCopy();
  const date = useRequestDate();
  return (
    <>
      {orderId && orderNumber ? (
        <>
          <SapilLink href={`/account/orders/${encodeURIComponent(orderId)}`} className="underline" dir="ltr">
            {orderNumber}
          </SapilLink>
          {" · "}
        </>
      ) : null}
      {createdAt ? `${date(createdAt)} · ` : ""}
      {t("account.itemCount", { count: itemCount })}
    </>
  );
}

/** Requested → … → refunded / completed (shared requestProgress). Phones name only the current step. */
function SapilProgress({ request }: { request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView }) {
  const t = useShopCopy();
  const steps = requestProgress(request);
  if (!steps) return null;
  return (
    <ol className="relative m-0 mt-[16px] flex list-none gap-[6px] p-0 max-600:pb-[24px]" aria-label={t("afterSales.flow.progressLabel")}>
      {steps.map((step) => (
        <li key={step.label} className="min-w-0 flex-1" aria-current={step.state === "current" ? "step" : undefined}>
          <span aria-hidden="true" className={cx("block h-[5px] rounded-full", step.state === "next" ? "bg-sapil-line" : "bg-sapil-accent")} />
          <span
            className={cx(
              "mt-[6px] block text-[12px] leading-[1.3]",
              step.state === "current" ? "font-[600] text-sapil-ink max-600:absolute max-600:inset-x-0 max-600:bottom-0" : "text-sapil-ink-2 max-600:sr-only",
            )}
          >
            {t(step.label)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function SapilCancelRequest({
  request,
  guest,
}: {
  request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  const cancel = useCancelRequest(request, guest);
  const link = cx(LINK, "min-h-[44px] text-[14px] disabled:opacity-60");
  return (
    <>
      {cancel.error ? (
        <p role="alert" className="mt-[8px] leading-[1.5] text-sapil-sale">
          {cancel.error}
        </p>
      ) : null}
      {!cancel.offered ? null : cancel.asking ? (
        <div role="group" aria-label={t("afterSales.cancel.confirm")} className="mt-[4px] flex flex-wrap items-center gap-x-[20px]">
          <b className="font-[600] text-sapil-ink">{t("afterSales.cancel.confirm")}</b>
          <button type="button" className={link} onClick={cancel.confirm} disabled={cancel.cancelling}>
            {cancel.cancelling ? t("orders.cancel.cancelling") : t("afterSales.cancel.yes")}
          </button>
          <button type="button" className={link} onClick={cancel.keep} disabled={cancel.cancelling}>
            {t("afterSales.cancel.keep")}
          </button>
        </div>
      ) : (
        <button type="button" className={cx(link, "mt-[4px]")} onClick={cancel.ask}>
          {t("afterSales.cancel.button")}
        </button>
      )}
    </>
  );
}

/** Items, the refusal reason, tracking number and refund: the shared card content (requestCard). */
function RequestBody({
  request,
  about,
  guest,
  children,
}: {
  request: StorefrontReturnSummaryView | StorefrontExchangeSummaryView;
  /** Why it was asked and what for. */
  about: string;
  guest?: ExchangeGuestProof;
  children?: React.ReactNode;
}) {
  const t = useShopCopy();
  const items = requestCardItems(request, t);
  const facts = requestCardFacts(request, t);
  return (
    <>
      <SapilProgress request={request} />
      {request.latestStatusMessage ? <p className="mt-[10px] text-[14px] leading-[1.5]">{request.latestStatusMessage}</p> : null}
      {facts.length > 0 ? (
        <dl className="mt-[6px] flex flex-col gap-[4px] text-[14px]">
          {facts.map((fact) => (
            <div key={fact.key} className="flex flex-wrap gap-x-[8px]">
              <dt className="text-sapil-ink-2">{fact.label}</dt>
              <dd dir={fact.code ? "ltr" : undefined} className="m-0 min-w-0 font-[600] [overflow-wrap:anywhere]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
      <div className="mt-[12px] border-t border-sapil-line pt-[12px] text-[14px] text-sapil-ink-2">
        {items.length > 0 ? (
          <ul className="list-none p-0 m-0 mb-[8px] flex flex-col gap-[8px]">
            {items.map((line) => (
              <li key={line.key}>
                <b className="block font-[600] text-sapil-ink">{line.name}</b>
                {line.detail}
              </li>
            ))}
          </ul>
        ) : null}
        <p>{about}</p>
        {request.customerNote ? (
          <p className="mt-[4px] [overflow-wrap:anywhere]">{t("afterSales.note", { note: request.customerNote })}</p>
        ) : null}
        <SapilCancelRequest request={request} guest={guest} />
      </div>
    </>
  );
}

/** A return request: status, what there is to tell and its items. `showOrder`: link its order (not on the order's own page). */
export function SapilReturnCard({
  item,
  showOrder = true,
  guest,
}: {
  item: StorefrontReturnSummaryView;
  showOrder?: boolean;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  return (
    <article className={CARD} data-sapil="return-request">
      <CardHead
        number={item.returnNumber}
        status={item.status}
        meta={<OrderMeta orderId={showOrder ? item.orderId : undefined} orderNumber={orderDisplayNumber(item)} createdAt={item.createdAt} itemCount={requestUnitCount(item)} />}
      />
      <RequestBody
        request={item}
        guest={guest}
        about={`${afterSalesOptionLabel("returnReason", item.reasonCode, t)} · ${afterSalesOptionLabel("returnResolution", item.requestedResolution, t)}`}
      />
    </article>
  );
}

/** An exchange request: as a return, plus the price difference and the replacement order. `guest`: the order's proof (tracking page). */
export function SapilExchangeCard({
  item,
  showOrder = true,
  guest,
}: {
  item: StorefrontExchangeSummaryView;
  showOrder?: boolean;
  guest?: ExchangeGuestProof;
}) {
  const t = useShopCopy();
  return (
    <article className={CARD} data-sapil="exchange-request">
      <CardHead
        number={item.exchangeNumber}
        status={item.status}
        meta={<OrderMeta orderId={showOrder ? item.orderId : undefined} orderNumber={orderDisplayNumber(item)} createdAt={item.createdAt} itemCount={requestUnitCount(item)} />}
      />
      <RequestBody
        request={item}
        guest={guest}
        about={`${afterSalesOptionLabel("exchangeReason", item.reasonCode, t)} · ${afterSalesOptionLabel("exchangeType", item.exchangeType, t)}`}
      >
        <SapilExchangeMoney exchangeRequestId={item.exchangeRequestId} money={item.money} guest={guest} />
        {!guest && item.replacementOrderId ? (
          <SapilLink href={`/account/orders/${encodeURIComponent(item.replacementOrderId)}`} className={cx(LINK, "mt-[12px] inline-block text-[14px]")}>
            {t("afterSales.viewReplacement")}
          </SapilLink>
        ) : null}
      </RequestBody>
    </article>
  );
}
