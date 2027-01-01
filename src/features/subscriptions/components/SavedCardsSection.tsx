"use client";

import { toastFailure } from "@/components/ui/Toaster";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { PageLoading } from "@/components/ui/PageLoading";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

import { removePaymentInstrument, type PaymentInstrumentSummary } from "../api/paymentInstrument.api";
import { subscriptionKeys } from "../api/subscription.keys";
import { useSavedCards } from "../hooks/useSavedCards";
import { instrumentInUse } from "../utils/subscriptionErrors";
import { CardLabel } from "@/components/ui/CardLabel";
import { cardSchemeName } from "../utils/subscriptionManagement";
import { SubscriptionErrorNotice } from "./SubscriptionStates";
import { BusyLabel } from "@/components/ui/BusyContent";

type RemovalFailure =
  /** A subscription still charges the card: replace it there first. */
  | { kind: "in_use"; instrumentId: string; subscriptionIds: string[] }
  | { kind: "error"; instrumentId: string; error: unknown };

/**
 * The shopper's saved cards for this market (cards saved for subscriptions),
 * with removal. A card a subscription still uses is refused by the backend
 * (`PAYMENT_INSTRUMENT_IN_USE`): the shopper is told why and sent to the
 * subscription to change its card first.
 */
export function SavedCardsSection() {
  const t = useShopCopy();
  // UAE-G1264: the same answer the Payments page reads for its "No saved cards" panel.
  const saved = useSavedCards();
  if (saved.status === "loading") return <PageLoading shape="list" label={t("payments.savedCards.loading")} />;
  if (saved.status === "failed") {
    return <SubscriptionErrorNotice error={saved.error} fallback={t("payments.savedCards.loadFailed")} onRetry={saved.retry} />;
  }
  if (saved.status === "none") return null;
  return <SavedCards zoneCode={saved.zoneCode} rows={saved.cards} />;
}

function SavedCards({ zoneCode, rows }: { zoneCode: string; rows: PaymentInstrumentSummary[] }) {
  const t = useShopCopy();
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<string | null>(null);
  const [failure, setFailure] = useState<RemovalFailure | null>(null);

  async function remove(card: PaymentInstrumentSummary) {
    if (removing) return;
    setRemoving(card.id);
    setFailure(null);
    try {
      await removePaymentInstrument(card.id, zoneCode);
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.instruments(zoneCode) });
    } catch (error) {
      const subscriptionIds = instrumentInUse(error);
      // U115: a toast too; the line under the card (with links to the subscriptions) stays.
      toastFailure(
        subscriptionIds
          ? t("payments.savedCards.inUse")
          : getUserFacingErrorMessage(error, t("payments.savedCards.removeFailed"), t),
        { inline: true },
      );
      setFailure(
        subscriptionIds
          ? { kind: "in_use", instrumentId: card.id, subscriptionIds }
          : { kind: "error", instrumentId: card.id, error },
      );
    } finally {
      setRemoving(null);
    }
  }

  return (
    <section aria-labelledby="saved-cards" className="mt-5 flex flex-col gap-3">
      <h3 id="saved-cards" className="m-0 text-body font-semibold text-sa-primary">
        {t("payments.savedCards.title")}
      </h3>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
        {rows.map((card) => {
          const expiry = card.expiryMonth && card.expiryYear ? `${card.expiryMonth}/${card.expiryYear}` : null;
          const cardFailure = failure?.instrumentId === card.id ? failure : null;
          return (
            <li key={card.id} className="flex flex-col gap-2 rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-4 in-[[data-brand=sapil]]:rounded-lg in-[[data-brand=sapil]]:border in-[[data-brand=sapil]]:border-sa-border in-[[data-brand=sapil]]:bg-surface in-[[data-brand=sapil]]:shadow-none">
              <div className="flex items-center justify-between gap-3">
                {/* Name and number as two isolated parts (UAE-G1303: Arabic read "4242Visa ••••"). */}
                <CardLabel
                  className="text-body-sm font-semibold text-sa-primary"
                  name={cardSchemeName(card.cardBrand, card.cardBrandName) ?? t("subs.card.card")}
                  last4={card.last4}
                />
                <button
                  aria-busy={Boolean(removing === card.id) || undefined}
                  type="button"
                  className="h-11 text-label font-semibold underline disabled:opacity-60"
                  aria-label={card.last4 ? t("payments.savedCards.removeLabel", { last4: card.last4 }) : undefined}
                  disabled={removing !== null}
                  onClick={() => void remove(card)}
                >
                  <BusyLabel busy={Boolean(removing === card.id)} status={t("payments.savedCards.removing")}>{t("payments.savedCards.remove")}</BusyLabel>
                </button>
              </div>
              {expiry ? <span className="text-caption text-sa-secondary">{t("subs.card.expires", { expiry })}</span> : null}
              {cardFailure?.kind === "in_use" ? (
                <div role="alert" className="flex flex-col gap-1 text-label">
                  <p className="m-0">{t("payments.savedCards.inUse")}</p>
                  {cardFailure.subscriptionIds.map((id) => (
                    <LocaleLink key={id} href={`/account/subscription/${encodeURIComponent(id)}`} className="font-semibold underline">
                      {t("payments.savedCards.openSubscription")}
                    </LocaleLink>
                  ))}
                </div>
              ) : null}
              {cardFailure?.kind === "error" ? (
                <SubscriptionErrorNotice error={cardFailure.error} fallback={t("payments.savedCards.removeFailed")} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
