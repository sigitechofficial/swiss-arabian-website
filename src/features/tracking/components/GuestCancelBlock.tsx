"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import { useFailureToast, useSuccessToast } from "@/components/ui/Toaster";
import { useGuestOrderCancel } from "@/features/orders/hooks/useCustomerOrders";
import { CancelOrderPanel, cancelErrorText } from "@/features/orders/components/AccountOrderDetailPageView";
import type { OrderTrackingSummary, TrackingProof } from "../api/orderTracking.service";

/**
 * Order tracking for a guest: cancel the whole order inside the cancellation window, when the
 * market lets everyone cancel online (the summary's cancellationWindow.canCancel says so). Item by
 * item cancelling stays on the account page.
 */
export function GuestCancelBlock({
  summary,
  proof,
  fetchedAt,
}: {
  summary: OrderTrackingSummary;
  proof: TrackingProof;
  /** When the summary was read: the countdown runs from it. */
  fetchedAt: number;
}) {
  const t = useShopCopy();
  const guestCancel = useGuestOrderCancel(summary.orderNumber, proof);

  const feedback = guestCancel.result
    ? guestCancel.result
    : guestCancel.failure
      ? { tone: "error" as const, text: cancelErrorText(guestCancel.failure, t) }
      : null;
  useSuccessToast(feedback?.tone === "success" ? feedback.text : null);
  useFailureToast(feedback?.tone === "error" ? feedback.text : null, { inline: true });

  const window = summary.cancellationWindow;
  if (!feedback && !window?.canCancel) return null;
  return (
    <div className="mb-[clamp(20px,3vw,28px)] flex flex-col gap-3">
      {feedback ? (
        <p className={`${orderNotice} ${orderNoticeTone[feedback.tone]}`} role="status">
          {feedback.text}
        </p>
      ) : null}
      {window?.canCancel ? (
        <CancelOrderPanel
          orderId={summary.orderId}
          window={window}
          fetchedAt={fetchedAt}
          pending={guestCancel.cancelling}
          onConfirm={guestCancel.cancel}
          onExpired={guestCancel.refresh}
          cancellableLines={[]}
          hasGifts={false}
          currency={summary.currency}
          pendingItems={false}
          itemsCancelledAt={0}
          onConfirmItems={() => undefined}
        />
      ) : null}
    </div>
  );
}
