"use client";

import { useState } from "react";
import { BusyLabel } from "@/components/ui/BusyContent";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  orderCancel,
  orderCancelBtn,
  orderCancelConfirm,
  orderNotice,
  orderNoticeTone,
} from "@/styles/accountChrome";
import { useStopOrder, type StopOrderTarget, type StopRequest } from "../hooks/useStopOrder";

/** "I no longer want this order" (`useStopOrder`): the question, or when it was asked. */
export function StopOrderBlock({
  target,
  stopRequest,
}: {
  target: StopOrderTarget;
  stopRequest: StopRequest | null | undefined;
}) {
  const t = useShopCopy();
  const stop = useStopOrder(target, stopRequest);
  const [confirming, setConfirming] = useState(false);

  if (!stop.askedOn && !stop.canAsk && !stop.error) return null;
  return (
    <div className="mb-[clamp(20px,3vw,28px)] flex flex-col gap-3">
      {stop.askedOn ? (
        <p className={`${orderNotice} ${orderNoticeTone.success}`} role="status">
          <b className="block font-semibold">{t("orders.stop.asked", { date: stop.askedOn })}</b>
          {t("orders.stop.askedBody")}
        </p>
      ) : null}
      {!stop.askedOn && stop.error ? (
        <p className={`${orderNotice} ${orderNoticeTone.error}`} role="alert">
          {t(stop.error === "tooLate" ? "orders.stop.tooLate" : "orders.stop.failed")}
        </p>
      ) : null}
      {stop.canAsk ? (
        <div className={orderCancel}>
          <div>
            <p className="m-0 text-body-sm font-semibold">{t("orders.stop.title")}</p>
            <p className="m-0 mt-0.5 text-caption">{t("orders.stop.body")}</p>
          </div>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-caption">{t("orders.stop.confirm")}</span>
              <button
                type="button"
                aria-busy={stop.asking || undefined}
                disabled={stop.asking}
                onClick={stop.ask}
                className={orderCancelConfirm}
              >
                <BusyLabel busy={stop.asking} status={t("orders.stop.sending")}>
                  {t("orders.stop.yes")}
                </BusyLabel>
              </button>
              <button
                type="button"
                disabled={stop.asking}
                onClick={() => setConfirming(false)}
                className="cursor-pointer border-0 bg-transparent p-0 text-caption font-medium text-inherit underline underline-offset-2 [font:inherit]"
              >
                {t("orders.cancel.keep")}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={orderCancelBtn}>
              {t("orders.stop.button")}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The order page's quieter form (owner, 2027-01-01: not a banner, "just a button somewhere"):
 * `useStopOrderPrompt` holds the state, `StopOrderButton` sits with the page's other actions in
 * the header, and `StopOrderPrompt` shows the short confirm, or the answer, under the header.
 */
export function useStopOrderPrompt(target: StopOrderTarget, stopRequest: StopRequest | null | undefined) {
  const stop = useStopOrder(target, stopRequest);
  const [confirming, setConfirming] = useState(false);
  return { stop, confirming, setConfirming };
}

type StopOrderPromptState = ReturnType<typeof useStopOrderPrompt>;

export function StopOrderButton({ prompt, className }: { prompt: StopOrderPromptState; className: string }) {
  const t = useShopCopy();
  if (!prompt.stop.canAsk || prompt.stop.askedOn) return null;
  return (
    <button
      type="button"
      aria-expanded={prompt.confirming}
      onClick={() => prompt.setConfirming(true)}
      className={className}
    >
      {t("orders.stop.button")}
    </button>
  );
}

export function StopOrderPrompt({ prompt }: { prompt: StopOrderPromptState }) {
  const t = useShopCopy();
  const { stop, confirming, setConfirming } = prompt;
  const asking = confirming && stop.canAsk && !stop.askedOn;
  if (!stop.askedOn && !stop.error && !asking) return null;
  return (
    <div className="flex w-full flex-col gap-3">
      {stop.askedOn ? (
        <p className={`${orderNotice} ${orderNoticeTone.success}`} role="status">
          <b className="block font-semibold">{t("orders.stop.asked", { date: stop.askedOn })}</b>
          {t("orders.stop.askedBody")}
        </p>
      ) : null}
      {!stop.askedOn && stop.error ? (
        <p className={`${orderNotice} ${orderNoticeTone.error}`} role="alert">
          {t(stop.error === "tooLate" ? "orders.stop.tooLate" : "orders.stop.failed")}
        </p>
      ) : null}
      {asking ? (
        <div className={orderCancel}>
          <div>
            <p className="m-0 text-body-sm font-semibold">{t("orders.stop.confirm")}</p>
            <p className="m-0 mt-0.5 text-caption">{t("orders.stop.body")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-busy={stop.asking || undefined}
              disabled={stop.asking}
              onClick={stop.ask}
              className={orderCancelConfirm}
            >
              <BusyLabel busy={stop.asking} status={t("orders.stop.sending")}>
                {t("orders.stop.yes")}
              </BusyLabel>
            </button>
            <button
              type="button"
              disabled={stop.asking}
              onClick={() => setConfirming(false)}
              className="cursor-pointer border-0 bg-transparent p-0 text-caption font-medium text-inherit underline underline-offset-2 [font:inherit]"
            >
              {t("orders.cancel.keep")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
