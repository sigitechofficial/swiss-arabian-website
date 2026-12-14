"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSearchParams } from "next/navigation";
import { useHydrated } from "@/hooks/useHydrated";
import { useSettlePayment } from "../hooks/usePaymentReturn";
import { useReturnToCheckout } from "../hooks/useReturnToCheckout";
import { getStoredOrderId } from "../utils/checkoutSession";
import { pickOrderId } from "./TamaraReturnView";
import { CheckoutSpinnerState, CheckoutStateShell } from "./CheckoutStateShell";
import { EM_SLOT, EmphasisCopy } from "./EmphasisCopy";
import { doneEm, doneTitle, stateEyebrow, stateIntro } from "@/styles/shopChrome";
import {
  checkoutCta,
  checkoutCtaInline,
  checkoutDone,
  checkoutDoneActions,
  checkoutError,
  checkoutLink,
} from "@/styles/checkoutChrome";
import { ForwardArrow } from "@/components/ui/ForwardArrow";

type SettleOutcome =
  | { kind: "paid" }
  | { kind: "failed" }
  | { kind: "timeout" }
  | { kind: "no-order" };

/**
 * Amwal hosted-payment-link return — BE contract `/payments/amwal/return`.
 * Query: `orderId`, `paymentTransactionId`, `paymentAttemptId`,
 * `provider=amwal`, `zone`, `lang` (ours); Amwal appends its own
 * `transaction_id`, which is never trusted.
 *
 * Amwal sends the shopper here after paying AND after closing its page, with no
 * result hint. So nothing here comes from the query: the page polls
 * `storefront/orders/:id/payment-status`, and the platform reads the payment
 * link from Amwal before it reports paid. A declined card leaves Amwal's link
 * payable (the order stays pending), so "still confirming" offers both the
 * order status and the way back to checkout.
 */
export function AmwalReturnView() {
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const t = useShopCopy();

  // The link names the order this payment was for (the backend adds it); the
  // order last placed in this browser is only a fallback.
  const orderId = hydrated ? pickOrderId(searchParams.getAll("orderId"), getStoredOrderId()) : null;

  const settlement = useSettlePayment(orderId);
  const outcome: SettleOutcome | null =
    hydrated && !orderId ? { kind: "no-order" } : settlement ? { kind: settlement.kind } : null;

  // Back to checkout with the bag; Amwal stays on offer (a declined card or a
  // closed page is not Amwal refusing the shopper).
  const back = useReturnToCheckout(orderId, null);

  if (!hydrated || !outcome) {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <CheckoutSpinnerState
          eyebrow={t("checkout.state.verificationPending")}
          title={t("checkout.state.pendingTitle")}
          body={t("checkout.state.dontClose")}
        />
      </CheckoutStateShell>
    );
  }

  if (outcome.kind === "paid") {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <CheckoutSpinnerState
          eyebrow={t("checkout.state.payment")}
          title={t("checkout.state.paidTitle")}
          body={t("checkout.state.paidBody")}
        />
      </CheckoutStateShell>
    );
  }

  const retry = orderId ? (
    <button
      type="button"
      className={`${checkoutCta} ${checkoutCtaInline}`}
      onClick={() => void back.go(false)}
      disabled={back.returning}
    >
      <span>{back.returning ? t("checkout.state.opening") : t("checkout.state.chooseAnother")}</span>
      <b aria-hidden="true"><ForwardArrow /></b>
    </button>
  ) : null;

  const keptError = back.failed ? (
    <p className={checkoutError} role="alert">
      {t("checkout.state.keptError")}
    </p>
  ) : null;

  if (outcome.kind === "failed") {
    return (
      <CheckoutStateShell current={t("checkout.state.payment")}>
        <section className={checkoutDone}>
          <p className={stateEyebrow}>{t("checkout.state.notCompleted")}</p>
          <h1 className={doneTitle} role="alert">
            <EmphasisCopy text={t("checkout.state.failedTitle", EM_SLOT)} em={t("checkout.state.failedEm")} className={doneEm} />
          </h1>
          <p className={stateIntro}>{t("checkout.amwal.notPaidBody")}</p>
          {keptError}
          <div className={checkoutDoneActions}>
            {retry}
            <LocaleLink className={checkoutLink} href="/">
              {t("checkout.state.returnHome")}
            </LocaleLink>
          </div>
        </section>
      </CheckoutStateShell>
    );
  }

  // Still pending after polling (paid but not yet confirmed, closed, or a card
  // declined on a link that stays payable), or no order in this browser.
  const noOrder = outcome.kind === "no-order";
  return (
    <CheckoutStateShell current={t("checkout.state.payment")}>
      <section className={checkoutDone}>
        <p className={stateEyebrow}>{t("checkout.state.confirmingEyebrow")}</p>
        <h1 className={doneTitle}>
          {noOrder ? (
            t("checkout.state.noOrderTitle")
          ) : (
            <>
              {t("checkout.state.pendingTitle")}
              <em className={doneEm}>…</em>
            </>
          )}
        </h1>
        <p className={stateIntro}>{noOrder ? t("checkout.state.noOrderBody") : t("checkout.amwal.unconfirmedBody")}</p>
        {keptError}
        <div className={checkoutDoneActions}>
          {orderId ? (
            <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href={`/order-confirmation/${orderId}?verify=1`}>
              <span>{t("checkout.state.orderStatus")}</span>
              <b aria-hidden="true"><ForwardArrow /></b>
            </LocaleLink>
          ) : (
            <LocaleLink className={`${checkoutCta} ${checkoutCtaInline}`} href="/">
              <span>{t("checkout.state.returnHome")}</span>
              <b aria-hidden="true"><ForwardArrow /></b>
            </LocaleLink>
          )}
          {orderId ? (
            <button
              type="button"
              className={checkoutLink}
              onClick={() => void back.go(false)}
              disabled={back.returning}
            >
              {back.returning ? t("checkout.state.opening") : t("checkout.state.backToCheckout")}
            </button>
          ) : null}
        </div>
      </section>
    </CheckoutStateShell>
  );
}
