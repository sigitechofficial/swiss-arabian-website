"use client";

import { ModalDialog } from "@/components/ui/ModalDialog";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { abandonPaymentStep, pollUntilPaymentSettles } from "../api/orders.service";
import {
  checkoutUrlFromIframe,
  finishPaidCheckout,
  installPaymobThreeDsCapture,
  paymobIframeReturnAction,
} from "../utils/paymobThreeDs";
import { englishTranslator, type Translator } from "@/lib/i18n/messages";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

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
    let cancelled = false;
    void pollUntilPaymentSettles(orderId, { attempts: 40, delayMs: 2000 }).then((result) => {
      if (cancelled || finishing.current) return;
      if (result.success) {
        settleSuccess();
        return;
      }
      if (result.status === "TIMEOUT") return;
      closeModal();
      setChallengeErrorCode(result.status === "DECLINED" ? "declined" : "unconfirmed");
    });
    return () => {
      cancelled = true;
    };
  }, [challengeUrl, orderId]);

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

/** While the overlay is open the page behind it does not scroll. */
export function useLockPageScroll() {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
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
    <ModalDialog
      open
      onClose={() => undefined}
      dismissible={false}
      labelledBy="paymob-3ds-title"
      initialFocus={frameRef}
      className="z-[400]"
    >
    <div className="flex h-full items-center justify-center bg-[#241f1b]/50 p-3 sm:p-6">
      <div
        className="flex h-[min(760px,92vh)] w-full max-w-[520px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_80px_rgba(36,31,27,0.28)]"
      >
        <div className="border-b border-[#eee6d8] px-5 py-4 text-center">
          <h2 id="paymob-3ds-title" className="m-0 text-[1.05rem] font-semibold text-[#241f1b]">
            {t("checkout.paymob.threeDs.title")}
          </h2>
          <p className="m-0 mt-1 text-[0.8rem] text-[#5b5148]">{t("checkout.paymob.threeDs.dontClose")}</p>
        </div>
        <iframe
          ref={frameRef}
          title={t("checkout.paymob.threeDs.frame")}
          src={src}
          className="min-h-0 w-full flex-1 border-0 bg-white"
          allow="payment *; publickey-credentials-get *"
          sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
          onLoad={onFrameLoad}
        />
        <div className="border-t border-[var(--line)] px-5 py-3 text-center">
          <button
            type="button"
            onClick={onCancel}
            disabled={cancelling}
            className="cursor-pointer border-0 bg-transparent p-0 text-[0.85rem] text-ink underline disabled:opacity-60"
          >
            {t("checkout.paymob.threeDs.cancel")}
          </button>
        </div>
      </div>
    </div>
    </ModalDialog>
  );
}
