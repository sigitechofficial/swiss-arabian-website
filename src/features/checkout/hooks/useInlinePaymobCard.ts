"use client";

import { paymentStartedFor } from "../utils/paymentStarted";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { lockBag, PAYMENT_ANSWER_LIMIT_MS, unlockBag } from "@/features/cart/utils/bagLock";
import { notePaymentTry, pollUntilPaymentSettles } from "../api/orders.service";
import {
  disposePaymobPixel,
  loadPaymobPixel,
  paymobPixelError,
  readPlacedOrder,
  resetPaymobPixel,
} from "../utils/paymobPixel";
import { finishPaidCheckout } from "../utils/paymobThreeDs";
import { CHECKOUT_FORM_ID } from "../context/WalletOrderPlacement";
import {
  INLINE_CARD_INCOMPLETE_EVENT,
  setInlineCardComplete,
  setInlineCardFormStatus,
} from "../utils/inlineCardState";
import {
  autoRetryDelay,
  CARD_FORM_LIMIT_MS,
  CARD_FORM_RESTART_MS,
  cardFormIssue,
  reportCardFormEvent,
  type CardFormIssue,
  type CardFormIssueReason,
  type CardFormStage,
} from "../utils/cardFormIssue";

/**
 * Paymob Pixel card form inside the checkout's payment step. Mounts the SDK
 * into `elementId` with the brand's `customStyle` (no pay button of its own:
 * the checkout's submit places the order, then fires `sa-inline-pay`, which
 * this hook turns into Pixel's `payFromOutside`). When Pixel reports the
 * payment complete, the platform is polled and a paid order opens the
 * confirmation.
 *
 * `ready`: Pixel shows its card frame (watchPixelForm). Until then the page shows our placeholder.
 * `failed` / `issue`: the form is not there and the shopper is told why, with Try again (owner,
 * Azure dev 2026-12-18: Pixel's own grey bars stayed for good with nothing said). A failure that is
 * safe to repeat (the script, starting Pixel, Pixel's own request refused) is repeated by itself
 * first (CARD_FORM_AUTO_RETRY_MS); past CARD_FORM_LIMIT_MS the message shows whatever is still on
 * its way, and the load goes on: a late form still appears and the message goes (D217).
 */
export function useInlinePaymobCard({
  orderId,
  clientSecret,
  publicKey,
  elementId,
  customStyle,
  amountUpdatedAt,
  sessionMs,
}: {
  orderId: string | null;
  clientSecret: string;
  publicKey: string | null | undefined;
  elementId: string;
  customStyle: Record<string, unknown>;
  /**
   * The open intention took a new total at this time (same client secret, UAE-G1181): Pixel reads the
   * intention again (`Pixel.updateIntentionData`) instead of being started again, so the card stays.
   */
  amountUpdatedAt?: number;
  /** How long our session call took (for the `loaded` report). */
  sessionMs?: number;
}) {
  // A round: one load from the start or from the shopper's Try again (tester 2026-12-12: a
  // disabled Pay alone was a dead end). Inside a round, automatic retries.
  const [round, setRound] = useState(0);
  const chainKey = `${publicKey ?? ""}|${clientSecret}|${elementId}|${round}`;
  const [auto, setAuto] = useState({ chain: chainKey, used: 0 });
  const autoRetries = auto.chain === chainKey ? auto.used : 0;
  // Which card form this is: a new session, round or retry is not ready until its own form is.
  const formKey = `${chainKey}|${autoRetries}`;
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [failure, setFailure] = useState<PixelFailure | null>(null);
  const startedAt = useRef(0);
  // When the provider script was there, ms after the form started (for the `loaded` report).
  const scriptAt = useRef<number | null>(null);
  // Whether the card details are complete: Pixel ignores Pay until they are, and never answers it.
  // Checkout asks before it places an order (inlineCardState), and the form then says what is missing.
  const cardValid = useRef(false);
  const [cardMissing, setCardMissing] = useState(false);
  useEffect(() => {
    const onIncomplete = () => setCardMissing(true);
    window.addEventListener(INLINE_CARD_INCOMPLETE_EVENT, onIncomplete);
    return () => {
      window.removeEventListener(INLINE_CARD_INCOMPLETE_EVENT, onIncomplete);
      setInlineCardComplete(null);
    };
  }, []);
  // SDK callbacks registered in the effect below read the latest values.
  const currentOrderId = useEffectEvent(() => orderId);
  const currentStyle = useEffectEvent(() => customStyle);

  useEffect(() => {
    startedAt.current = Date.now();
    scriptAt.current = null;
  }, [chainKey]);

  useEffect(() => {
    if (!publicKey) return;
    let cancelled = false;
    cardValid.current = false;
    setInlineCardComplete(false);
    let watcher: { disconnect: () => void } | null = null;
    const key = `${publicKey}|${clientSecret}|${elementId}|${round}|${autoRetries}`;
    const fail = (stage: CardFormStage, reason: CardFormIssueReason) => {
      if (!cancelled) setFailure({ key, stage, reason });
    };
    const pixelScript = loadPaymobPixel();
    pixelScript.promise
      .then(() => {
        if (scriptAt.current == null)
          scriptAt.current = Date.now() - startedAt.current;
        if (cancelled || !window.Pixel) return;
        const host = document.getElementById(elementId);
        if (!host) return;
        disposePaymobPixel(elementId);
        try {
          new window.Pixel({
            publicKey,
            clientSecret,
            paymentMethods: ["card"],
            elementId,
            disablePay: true,
            showSaveCard: false,
            forceSaveCard: false,
            // No "Powered by paymob" under the form: shoppers never see the gateway (D201).
            showPaymobLogo: false,
            cardValidationChanged: (isValid) => {
              if (cancelled) return;
              cardValid.current = isValid;
              setInlineCardComplete(isValid);
              if (isValid) setCardMissing(false);
            },
            // The card is being sent: the bag stays locked until the result (bagLock).
            beforePaymentComplete: async () => {
              lockBag("card", { limitMs: PAYMENT_ANSWER_LIMIT_MS });
              return true;
            },
            afterPaymentComplete: async () => {
              const id = currentOrderId();
              if (!id) return;
              const result = await pollUntilPaymentSettles(id);
              if (result.success) finishPaidCheckout(id);
              // No answer yet (TIMEOUT) is not a failure: the lock's own limit ends it.
              else if (result.status !== "TIMEOUT") unlockBag("card");
            },
            customStyle: currentStyle(),
          });
        } catch {
          fail("mount", "mount_failed");
          return;
        }
        watcher = watchPixelForm(host, {
          onReady: () => {
            if (!cancelled) setReadyKey(key);
          },
          error: () => paymobPixelError(elementId),
          onError: () => fail("provider", "provider_error"),
        });
      })
      .catch(() => fail("script", "script_failed"));
    return () => {
      cancelled = true;
      watcher?.disconnect();
      pixelScript.cancel();
      disposePaymobPixel(elementId);
    };
  }, [clientSecret, publicKey, elementId, round, autoRetries]);

  // The form is on the page, and it is reading the order it is about to pay.
  const onPage = useRef(false);
  const readingOrder = useRef(false);
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
    };
  }, []);

  useEffect(() => {
    function send(id: string) {
      notePaymentTry(id);
      window.dispatchEvent(new Event("payFromOutside"));
      if (!cardValid.current) unlockBag("card");
    }
    function pay(event: Event) {
      const id =
        (event as CustomEvent<{ orderId?: string }>).detail?.orderId || orderId;
      // Nor without a payment of ours for this order (641): checkout starts it before it asks.
      if (!id || !paymentStartedFor(id)) {
        unlockBag("card");
        return;
      }
      // Nothing is sent with the card not filled in: Pixel says what is missing.
      if (!cardValid.current || !window.Pixel?.updateIntentionData) {
        send(id);
        return;
      }
      // Pressed again meanwhile: the first press pays.
      if (readingOrder.current) return;
      readingOrder.current = true;
      void readPlacedOrder(elementId).then(() => {
        readingOrder.current = false;
        // The shopper left the form meanwhile: nobody is paying.
        if (onPage.current) send(id);
        else unlockBag("card");
      });
    }
    window.addEventListener("sa-inline-pay", pay);
    return () => window.removeEventListener("sa-inline-pay", pay);
  }, [orderId, elementId]);

  const ready = readyKey === formKey;
  const currentFailure = !ready && failure?.key === formKey ? failure : null;
  const retryDelay = currentFailure ? autoRetryDelay(autoRetries) : null;

  // A failure of this form: retried by itself while retries are left, else said (and reported).
  useEffect(() => {
    if (!currentFailure) return;
    reportCardFormEvent({
      provider: "paymob",
      stage: currentFailure.stage,
      reason: currentFailure.reason,
      outcome: retryDelay == null ? "failed" : "retrying",
      attempt: autoRetries,
      elapsedMs: Date.now() - startedAt.current,
    });
    if (retryDelay == null) return;
    const timer = window.setTimeout(() => {
      if (currentFailure.stage === "script") resetPaymobPixel();
      setAuto({ chain: chainKey, used: autoRetries + 1 });
    }, retryDelay);
    return () => window.clearTimeout(timer);
  }, [currentFailure, retryDelay, autoRetries, chainKey]);

  // Still not ready after the limit: say so, with a way on (the form sat on "Loading" for 20 s on
  // dev). The load goes on: a slow script that arrives later still shows the form, and the
  // message goes away (D217: it took 62 s once, and the page stayed "didn't load" for good).
  // Pixel's own request that never answers (it has no timeout) is started once more.
  const [overLimitKey, setOverLimitKey] = useState<string | null>(null);
  const overLimit = overLimitKey === chainKey;
  const onLimit = useEffectEvent(() => {
    setOverLimitKey(chainKey);
    const scriptHere = typeof window !== "undefined" && Boolean(window.Pixel);
    reportCardFormEvent({
      provider: "paymob",
      stage: scriptHere ? "frame" : "script",
      reason: "frame_timeout",
      outcome: "failed",
      attempt: autoRetries,
      elapsedMs: Date.now() - startedAt.current,
    });
    // The load goes on: restarting here threw away loads that were about to finish (UAE-G1181).
  });
  // Still nothing long after the limit: Pixel's own request (it has no timeout) may hang for good,
  // so Pixel is started once more; a script still downloading is left to finish (D217).
  const onRestart = useEffectEvent(() => {
    const scriptHere = typeof window !== "undefined" && Boolean(window.Pixel);
    if (scriptHere && !currentFailure && autoRetries === 0)
      setAuto({ chain: chainKey, used: 1 });
  });
  useEffect(() => {
    if (ready) return;
    const limit = window.setTimeout(onLimit, CARD_FORM_LIMIT_MS);
    const restart = window.setTimeout(onRestart, CARD_FORM_RESTART_MS);
    return () => {
      window.clearTimeout(limit);
      window.clearTimeout(restart);
    };
  }, [ready, chainKey]);

  // Every form that shows: once, with how long each step took (UAE-G1181), so a slow load shows where.
  const onLoaded = useEffectEvent(() => {
    const elapsed = Date.now() - startedAt.current;
    reportCardFormEvent({
      provider: "paymob",
      stage: "frame",
      reason: "ok",
      outcome: "loaded",
      attempt: autoRetries,
      elapsedMs: elapsed,
      ...(scriptAt.current != null ? { scriptMs: scriptAt.current } : {}),
      ...(sessionMs != null ? { sessionMs } : {}),
      frameMs: elapsed,
    });
  });
  // A form that came after a failure or the limit: said in the log too.
  const onRecovered = useEffectEvent(() => {
    if (autoRetries === 0 && !overLimit) return;
    reportCardFormEvent({
      provider: "paymob",
      stage: "frame",
      reason: failure?.reason ?? "frame_timeout",
      outcome: "recovered",
      attempt: autoRetries,
      elapsedMs: Date.now() - startedAt.current,
    });
  });
  useEffect(() => {
    if (!ready) return;
    onLoaded();
    onRecovered();
  }, [ready]);

  const shownFailed =
    !ready && ((currentFailure !== null && retryDelay == null) || overLimit);
  const issue: CardFormIssue | null = shownFailed
    ? cardFormIssue(
        currentFailure?.reason ?? failure?.reason ?? "frame_timeout",
      )
    : null;
  const retry = () => {
    resetPaymobPixel();
    setFailure(null);
    setReadyKey(null);
    setRound((n) => n + 1);
  };
  // The open intention took a new total (UAE-G1181): Pixel reads it again and keeps the typed card. A
  // form still loading reads it once it shows. If Pixel cannot, the form is started again (correct amount
  // before anything else).
  const appliedUpdate = useRef<number | undefined>(undefined);
  const onUpdateFailed = useEffectEvent(() => retry());
  useEffect(() => {
    if (
      amountUpdatedAt == null ||
      appliedUpdate.current === amountUpdatedAt ||
      !ready
    )
      return;
    appliedUpdate.current = amountUpdatedAt;
    // A Pixel without updateIntentionData counts as a failed read: the form is started again.
    const reading =
      window.Pixel?.updateIntentionData?.(elementId) ??
      Promise.reject(new Error("no updateIntentionData"));
    reading.catch(() => onUpdateFailed());
  }, [amountUpdatedAt, ready, elementId]);

  // The page's Pay and the order placement wait for this form (tester HIGH 1, 2026-12-12).
  useEffect(() => {
    setInlineCardFormStatus(
      shownFailed ? "failed" : ready ? "ready" : "loading",
    );
  }, [shownFailed, ready]);
  useEffect(() => () => setInlineCardFormStatus(null), []);

  return { failed: shownFailed, issue, ready, retry, cardMissing: ready && cardMissing };
}

type PixelFailure = {
  key: string;
  stage: CardFormStage;
  reason: CardFormIssueReason;
};

export { CARD_FORM_LIMIT_MS };

/** How often the watcher looks again (Pixel draws inside a shadow root no observer of ours sees). */
const PIXEL_WATCH_EVERY_MS = 200;

/** The first match in `root` or in any open shadow root under it (Pixel draws in one). */
function findDeep(root: ParentNode, selector: string): Element | null {
  const direct = root.querySelector(selector);
  if (direct) return direct;
  for (const element of root.querySelectorAll("*")) {
    if (element.shadowRoot) {
      const found = findDeep(element.shadowRoot, selector);
      if (found) return found;
    }
  }
  return null;
}

/** Pixel shows its card frame: it keeps it `display: none` until the frame says it is ready. */
function frameShown(frame: Element): boolean {
  if (!frame.isConnected) return false;
  if (frame instanceof HTMLElement && frame.style.display === "none")
    return false;
  return window.getComputedStyle(frame).display !== "none";
}

/**
 * Pixel hides its card frame with `display: none` while it loads, and Chrome gives a hidden frame of
 * another site so little time that on a busy device it is ready late or never (2026-12-31: 1 s when
 * drawn; 2 to 8 s, or not within 11 s, when hidden). So it is drawn, but see-through and out of
 * reach, until Pixel shows it. Its own `style` stays as Pixel set it: that is how we know.
 */
const HIDDEN_FRAME_LOADS_CSS =
  'iframe[style*="display: none"]{display:block!important;position:absolute!important;opacity:0!important;pointer-events:none!important}';

function letHiddenFrameLoad(frame: Element): void {
  const root = frame.getRootNode();
  if (!(root instanceof ShadowRoot)) return;
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(HIDDEN_FRAME_LOADS_CSS);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  } catch {
    // An older browser: the frame loads hidden, as Pixel has it.
  }
}

/**
 * Calls `onReady` once Pixel **shows** its card form in `host`. Pixel (1.2.x) draws inside an open
 * shadow root (neither `host.querySelector` nor a MutationObserver on `host` sees it), first its
 * own grey bars, with the card frame added but kept `display: none` until the frame posts
 * `isIframeLoaded` and the card token exists. So neither the frame being there nor its `load` event
 * means the shopper can type a card (owner, Azure dev 2026-12-18: our placeholder was taken away on
 * those, and Pixel's bars stayed for good). Ready: the frame is shown, or a form is drawn without a
 * frame. `error` (Pixel's own refusal) ends the watch with `onError`. Never ready by a timer: the
 * caller's limit says it did not load instead. Returns a handle to stop watching.
 */
export function watchPixelForm(
  host: HTMLElement,
  handlers: {
    onReady: () => void;
    error?: () => string | null;
    onError?: (message: string) => void;
  },
): { disconnect: () => void } {
  let done = false;
  let helped: Element | null = null;
  const finish = (then: () => void) => {
    if (done) return;
    done = true;
    stop();
    then();
  };
  const check = () => {
    if (done) return;
    const message = handlers.error?.();
    if (message) {
      finish(() => handlers.onError?.(message));
      return;
    }
    const frame = findDeep(host, "iframe");
    if (frame) {
      if (frame !== helped) {
        helped = frame;
        letHiddenFrameLoad(frame);
      }
      if (frameShown(frame)) finish(handlers.onReady);
      return;
    }
    if (findDeep(host, "input, form")) finish(handlers.onReady);
  };
  const observer = new MutationObserver(check);
  observer.observe(host, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["style"],
  });
  const poll = setInterval(check, PIXEL_WATCH_EVERY_MS);
  function stop() {
    observer.disconnect();
    clearInterval(poll);
  }
  check();
  return {
    disconnect: () => {
      done = true;
      stop();
    },
  };
}

/** Places the order from inside a payment form (the checkout page's form). */
export function submitCheckoutForm() {
  const form = document.getElementById(CHECKOUT_FORM_ID);
  if (form instanceof HTMLFormElement) form.requestSubmit();
}
