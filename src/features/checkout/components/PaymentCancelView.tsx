"use client";

import { useFailureToast } from "@/components/ui/Toaster";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useSearchParams } from "next/navigation";
import { useHydrated } from "@/hooks/useHydrated";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { storedOrderIdIf, usePaymentRetry } from "../hooks/usePaymentReturn";
import { useReturnToCheckout } from "../hooks/useReturnToCheckout";
import { asksToRetryNow } from "../utils/paymentRetryHref";
import { CheckoutSpinnerState, CheckoutStateShell } from "./CheckoutStateShell";
import { EM_SLOT, EmphasisCopy } from "./EmphasisCopy";
import { collectionTitle, doneEm, doneTitle, stateEyebrow, stateIntro } from "@/styles/shopChrome";
import {
  checkoutCta,
  checkoutCtaInline,
  checkoutDone,
  checkoutDoneActions,
  checkoutEmpty,
  checkoutError,
  checkoutLink,
} from "@/styles/checkoutChrome";
import { ForwardArrow } from "@/components/ui/ForwardArrow";


/**
 * Gateway cancel URL, and the retry screen for any placed-but-unpaid order.
 * Cancelling payment never cancels the order — it just waits to be paid.
 */
export function PaymentCancelView() {
  const copy = useShopCopy();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const { orderId, orderNumber, retrying, error: retryError, retry, canRetry, closed, opening } = usePaymentRetry({
    queryOrderId: searchParams.get("orderId"),
    storedOrderId: storedOrderIdIf(hydrated),
    // Sent here straight from checkout when the gateway returned no payment page.
    gatewayReason: searchParams.get("reason") === "gateway",
    startNow: asksToRetryNow(searchParams),
  });
  // Pay another way: the unpaid order is released and its bag goes back to checkout.
  const other = useReturnToCheckout(orderId, null);
  const error = other.failed
    ? copy("checkout.state.keptError")
    : !retryError
    ? null
    : retryError.kind === "gateway"
      ? copy("checkout.err.gateway")
      : retryError.kind === "rejected"
        ? retryError.message
        : retryError.message || copy("checkout.err.retryPayment");
  // U115: a failed action is also a toast (the line on the page stays).
  useFailureToast(error, { inline: true });

  if (hydrated && !orderId) {
    return (
      <CheckoutStateShell current={copy("checkout.state.payment")}>
        <section className={checkoutEmpty}>
          <p className={stateEyebrow}>{copy("checkout.state.payment")}</p>
          <h1 className={collectionTitle}>{copy("checkout.state.sessionEnded")}</h1>
          <p className={stateIntro}>{copy("checkout.state.sessionEndedBody")}</p>
          <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href="/cart">
            <span>{copy("checkout.orderChanged.backToBag")}</span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </LocaleLink>
        </section>
      </CheckoutStateShell>
    );
  }

  // "Try again" was already pressed: the payment opens without a second click.
  if (opening) {
    return (
      <CheckoutStateShell current={copy("checkout.state.payment")}>
        <CheckoutSpinnerState
          eyebrow={copy("checkout.state.payment")}
          title={copy("checkout.state.openingPayment")}
          body={copy("checkout.state.dontClose")}
        />
      </CheckoutStateShell>
    );
  }

  // Checkout was opened while this order's payment may still go through: nothing was cancelled, and
  // only the shopper can say so.
  if (hydrated && orderId && searchParams.get("state") === "open" && !closed) {
    return (
      <CheckoutStateShell current={copy("checkout.state.payment")}>
        <section className={checkoutEmpty}>
          <p className={stateEyebrow}>{copy("checkout.state.payment")}</p>
          <h1 className={collectionTitle}>{copy("checkout.state.openTitle")}</h1>
          <p className={stateIntro}>{copy("checkout.state.openBody")}</p>
          {error ? (
            <p className={checkoutError} role="alert">
              {error}
            </p>
          ) : null}
          <div className={checkoutDoneActions}>
            <LocaleLink
              className={`${checkoutCta} ${checkoutCtaInline}`}
              href={`/order-confirmation/${encodeURIComponent(orderId)}?verify=1`}
            >
              <span>{copy("checkout.state.orderStatus")}</span>
              <b aria-hidden="true"><ForwardArrow /></b>
            </LocaleLink>
            <button
              type="button"
              className={checkoutLink}
              onClick={() => void other.go(false)}
              disabled={other.returning}
            >
              {other.returning ? copy("checkout.state.opening") : copy("checkout.state.openCancel")}
            </button>
          </div>
        </section>
      </CheckoutStateShell>
    );
  }

  if (closed) {
    return (
      <CheckoutStateShell current={copy("checkout.state.payment")}>
        <section className={checkoutEmpty}>
          <p className={stateEyebrow}>{copy("checkout.state.notCompleted")}</p>
          <h1 className={collectionTitle}>{copy("checkout.state.sessionEnded")}</h1>
          <p className={stateIntro}>{copy("checkout.state.sessionEndedBody")}</p>
          {error ? (
            <p className={checkoutError} role="alert">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            className={`${checkoutCta} ${checkoutCtaInline}`}
            onClick={() => void other.go(false)}
            disabled={other.returning}
          >
            <span>{copy("checkout.orderChanged.backToBag")}</span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </button>
        </section>
      </CheckoutStateShell>
    );
  }

  return (
    <CheckoutStateShell current={copy("checkout.state.payment")}>
      <section className={checkoutDone}>
        <p className={stateEyebrow}>{copy("checkout.state.notCompleted")}</p>
        <h1 className={doneTitle}>
          <EmphasisCopy text={copy("checkout.state.savedTitle", EM_SLOT)} em={copy("checkout.state.savedEm")} className={doneEm} />
        </h1>
        <p className={stateIntro}>
          {orderNumber
            ? copy("checkout.state.waitingNumbered", { number: orderNumber })
            : copy("checkout.state.waiting")}{" "}
          {copy("checkout.state.finishLater")}
        </p>
        {error ? (
          <p className={checkoutError} role="alert">
            {error}
          </p>
        ) : null}
        <div className={checkoutDoneActions}>
          <button
            type="button"
            className={`${checkoutCta} ${checkoutCtaInline}`}
            onClick={() => void retry()}
            // Only once the order is known to be unpaid (D135).
            disabled={retrying || other.returning || !hydrated || !canRetry}
          >
            <span>{retrying ? copy("checkout.state.openingPayment") : copy("checkout.state.retryPayment")}</span>
            <b aria-hidden="true"><ForwardArrow /></b>
          </button>
          <button
            type="button"
            className={checkoutLink}
            onClick={() => void other.go(false)}
            disabled={retrying || other.returning || !hydrated}
          >
            {other.returning ? copy("checkout.state.opening") : copy("checkout.state.chooseAnother")}
          </button>
          <LocaleLink className={checkoutLink} href="/">
            {copy("checkout.state.returnHome")}
          </LocaleLink>
        </div>
      </section>
    </CheckoutStateShell>
  );
}
