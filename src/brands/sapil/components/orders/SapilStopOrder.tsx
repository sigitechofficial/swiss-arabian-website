"use client";

import { useState } from "react";
import { BusyLabel } from "@/components/ui/BusyContent";
import { useStopOrder, type StopOrderTarget, type StopRequest } from "@/features/orders/hooks/useStopOrder";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { Button, cx } from "../../ui";
import { buttonClass } from "../../ui/Button";

const SMALL = "!h-[40px] !px-[16px] !text-[14px]";

/** Sapil's "I no longer want this order" (shared `useStopOrder` and wording). */
export function SapilStopOrder({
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
  if (stop.askedOn || (stop.error && !stop.canAsk)) {
    return (
      <p
        role={stop.askedOn ? "status" : "alert"}
        className="bg-sapil-white rounded-[20px] py-[14px] px-[20px] mb-[20px] text-[14px]"
      >
        {stop.askedOn ? (
          <>
            <b className="block font-[600]">{t("orders.stop.asked", { date: stop.askedOn })}</b>
            {t("orders.stop.askedBody")}
          </>
        ) : (
          t(stop.error === "tooLate" ? "orders.stop.tooLate" : "orders.stop.failed")
        )}
      </p>
    );
  }
  return (
    <div
      data-sapil="stop-order"
      className="flex items-center justify-between gap-[12px] flex-wrap bg-sapil-p-butter rounded-[20px] py-[16px] px-[20px] mb-[20px]"
    >
      <div>
        <b className="block text-[15px] font-[600]">{t("orders.stop.title")}</b>
        <span className="text-[13px] text-sapil-ink-2">{t("orders.stop.body")}</span>
        {stop.error ? (
          <span role="alert" className="block text-[13px] text-sapil-sale">
            {t("orders.stop.failed")}
          </span>
        ) : null}
      </div>
      {confirming ? (
        <div className="flex items-center gap-[12px] flex-wrap">
          <span className="text-[14px]">{t("orders.stop.confirm")}</span>
          <Button onClick={stop.ask} disabled={stop.asking} aria-busy={stop.asking || undefined} className={SMALL}>
            <BusyLabel busy={stop.asking} status={t("orders.stop.sending")}>
              {t("orders.stop.yes")}
            </BusyLabel>
          </Button>
          <button
            type="button"
            disabled={stop.asking}
            onClick={() => setConfirming(false)}
            className={cx(buttonClass("link"), "!text-[14px]")}
          >
            {t("orders.cancel.keep")}
          </button>
        </div>
      ) : (
        <Button variant="line" onClick={() => setConfirming(true)} className={SMALL}>
          {t("orders.stop.button")}
        </Button>
      )}
    </div>
  );
}
