"use client";

import { ContentModal } from "@/components/ui/ContentModal";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { unlockBag } from "@/features/cart/utils/bagLock";
import { abandonPaymentStep, pollUntilPaymentSettles } from "../api/orders.service";
import {
  checkoutUrlFromIframe,
  finishPaidCheckout,
  installPaymobThreeDsCapture,
  onPaymobTriesUsed,
  paymobIframeReturnAction,
} from "../utils/paymobThreeDs";
import { isFailedPaymentReturnMessage } from "../utils/paymentReturn";
import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

/** While the bank's step is open the order is asked this often: codes by SMS can take minutes. */
const BANK_STEP_POLL = { attempts: 600, delayMs: 3000 };

/** Why the 3-D Secure step did not finish (each brand words it). */
export type PaymobThreeDsError = "cancelled" | "declined" | "unconfirmed";

/** Swiss Arabian's sentences (also the default for any brand without its own), in the page's language. */
export function paymobThreeDsErrorText(error: PaymobThreeDsError, t: Translator = englishTranslator): string {
  if (error === "cancelled") return t("checkout.paymob.threeDs.cancelled");
  if (error === "declined") return t("checkout.stripe.error.declined");
  return t("checkout.paymob.error.unconfirmed");
}

/** What a brand's 3-D Secure overlay receives: the bank's page and its frame. */
export type PaymobThreeDsModalProps = {
  src: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
  onFrameLoad: () => void;
  /** The shopper leaves the bank's step (DECISIONS #9): the payment is abandoned on the server. */
  onCancel: () => void;
  /** True while the cancel is being sent. */
  cancelling: boolean;
};

/**
 * Paymob's 3-D Secure step: opens the bank's page in an overlay when Pixel
 * asks for it, watches the frame and the order, then opens the confirmation
 * or reports why it did not finish. `Modal`: the brand's overlay (default:
 * Swiss Arabian's). `challengeErrorCode` is for brands that word it
 * themselves; `challengeError` is the default sentence.
 */
export function usePaymobThreeDsModal(
  orderId: string | null,
  { Modal = PaymobThreeDsModal }: { Modal?: ComponentType<PaymobThreeDsModalProps> } = {},
) {
  const t = useShopCopy();
  const [challengeUrl, setChallengeUrl] = useState<string | null>(null);
  const [challengeErrorCode, setChallengeErrorCode] = useState<PaymobThreeDsError | null>(null);
  const finishing = useRef(false);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    finishing.current = false;
    return installPaymobThreeDsCapture((url) => {
      finishing.current = false;
      setChallengeErrorCode(null);
      setChallengeUrl(url);
    });
  }, []);

  // That payment is over and a new one opens: "try again with the same card" is no longer true.
  useEffect(() => onPaymobTriesUsed(() => setChallengeErrorCode(null)), []);

  function closeModal() {
    setChallengeUrl(null);
  }

  function onSuccess() {
    if (!orderId || finishing.current) return;
    finishing.current = true;
    closeModal();
    finishPaidCheckout(orderId);
  }

  function onCancel() {
    closeModal();
    unlockBag("card");
    setChallengeErrorCode("cancelled");
  }

  /**
   * The shopper's Cancel (DECISIONS #9): the server abandons the open payment (closed at the
   * provider where it can be; a late success is still recorded), then the shopper can pay again.
   * Pressed after the bank already answered: the answer wins (finishing).
   */
  async function cancelByShopper() {
    if (!orderId || finishing.current || cancelling) return;
    setCancelling(true);
    try {
      await abandonPaymentStep(orderId);
      if (!finishing.current) onCancel();
    } catch {
      // Not recorded: the step stays open (the bank's answer or the order status poll still ends it).
      setChallengeErrorCode(null);
    } finally {
      setCancelling(false);
    }
  }

  function handleFrameLocation(frame: HTMLIFrameElement | null) {
    if (!orderId || finishing.current) return;
    const path = checkoutUrlFromIframe(frame);
    if (!path) return;
    if (paymobIframeReturnAction(path) === "cancel") {
      onCancel();
      return;
    }
    onSuccess();
  }

  // Effects below call the latest handlers without restarting polling.
  const settleSuccess = useEffectEvent(() => onSuccess());
  const checkFrameLocation = useEffectEvent((frame: HTMLIFrameElement | null) =>
    handleFrameLocation(frame),
  );

  useEffect(() => {
    if (!challengeUrl || !orderId) return;
    const stop = new AbortController();
    void pollUntilPaymentSettles(orderId, { ...BANK_STEP_POLL, signal: stop.signal }).then((result) => {
      if (stop.signal.aborted || finishing.current) return;
      if (result.success) {
        settleSuccess();
        return;
      }
      if (result.status === "TIMEOUT") return;
      closeModal();
      unlockBag("card");
      setChallengeErrorCode(result.status === "DECLINED" ? "declined" : "unconfirmed");
    });
    return () => stop.abort();
  }, [challengeUrl, orderId]);

  // Paymob can send the shopper back to another of our addresses than this one (its account keeps
  // one return address for every shop and market). The frame's address cannot be read then, so that
  // page says itself that the payment failed (paymentReturnScript). A success is never taken from
  // it: the order says that.
  const onReturnMessage = useEffectEvent((event: MessageEvent) => {
    if (finishing.current || !frameRef.current || event.source !== frameRef.current.contentWindow) return;
    if (isFailedPaymentReturnMessage(event.data)) onCancel();
  });
  useEffect(() => {
    if (!challengeUrl) return;
    const listen = (event: MessageEvent) => onReturnMessage(event);
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [challengeUrl]);

  useEffect(() => {
    if (!challengeUrl) return;
    const tick = () => checkFrameLocation(frameRef.current);
    const timer = window.setInterval(tick, 400);
    return () => window.clearInterval(timer);
  }, [challengeUrl, orderId]);

  return {
    challengeErrorCode,
    challengeError: challengeErrorCode ? paymobThreeDsErrorText(challengeErrorCode, t) : null,
    overlay: challengeUrl ? (
      <Modal
        src={challengeUrl}
        frameRef={frameRef}
        onFrameLoad={() => handleFrameLocation(frameRef.current)}
        onCancel={() => void cancelByShopper()}
        cancelling={cancelling}
      />
    ) : null,
  };
}

/**
 * Swiss Arabian's 3-D Secure overlay, on the site's modal dialog (UAE-G373): focus moves to the
 * bank's page and stays in the dialog, the checkout behind is inert. Escape and the backdrop do not
 * dismiss it: the shared hook closes it when the bank answers (the bank page's own cancel included)
 * or after the shopper's Cancel payment has been recorded (DECISIONS #9).
 */
function PaymobThreeDsModal({ src, frameRef, onFrameLoad, onCancel, cancelling }: PaymobThreeDsModalProps) {
  const t = useShopCopy();

  return (
    // The site's one content modal (owner 2026-12-12), not dismissible: Escape, Back and the
    // backdrop never cancel a payment mid-challenge; the bank's page keeps focus.
    <ContentModal
      onClose={() => undefined}
      dismissible={false}
      title={t("checkout.paymob.threeDs.title")}
      size="sm"
      tall
      initialFocus={frameRef}
      zIndexClass="z-[400]"
      flush
      bodyClassName="flex flex-col"
      footer={
        <div className="text-center">
          <button
            type="button"
            onClick={onCancel}
            disabled={cancelling}
            className="cursor-pointer border-0 bg-transparent p-0 text-label text-[var(--brand-ink)] underline disabled:opacity-60"
          >
            {t("checkout.paymob.threeDs.cancel")}
          </button>
        </div>
      }
    >
      <p className="m-0 px-6 pb-3 text-label text-[var(--brand-muted)]">{t("checkout.paymob.threeDs.dontClose")}</p>
      <iframe
        ref={frameRef}
        title={t("checkout.paymob.threeDs.frame")}
        src={src}
        className="min-h-0 w-full flex-1 border-0 bg-white"
        allow="payment *; publickey-credentials-get *"
        sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
        onLoad={onFrameLoad}
      />
    </ContentModal>
  );
}
