"use client";

import { accountSectionTitle } from "@/styles/accountChrome";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { AccountPageShell } from "@/features/account/components/AccountPageShell";
import { AccountPageTitle } from "@/features/account/components/AccountPageTitle";
import { accountContainer } from "@/features/account/constants/accountLayout";
import { brandFeatureEnabled } from "@/lib/brand/features";
import { SavedCardsSection } from "@/features/subscriptions/components/SavedCardsSection";
import { useSavedCards } from "@/features/subscriptions/hooks/useSavedCards";


/**
 * Payments: the cards saved for subscriptions (with removal). No invented cards. What checkout
 * accepts and the payment history were dropped (owner, 2027-01-01): checkout already shows the
 * methods, and every payment is on its order in Purchase history.
 */
export function PaymentsPageView() {
  const t = useShopCopy();
  // UAE-G1264: "No saved cards" only when the shopper has none (the list above reads the same answer).
  const saved = useSavedCards();
  const showNoCards = saved.status === "none";
  return (
    <AccountPageShell>
      <AccountPageTitle title={t("account.tab.payments")} subtitle={t("payments.subtitle")} />

      <section className={`${accountContainer} pt-2 pb-[clamp(2rem,4vw,3rem)]`}>
        <h2 className={accountSectionTitle}>{t("account.paymentMethods")}</h2>
        <p className="mt-1 text-label text-sa-secondary">{t("payments.methodsText")}</p>
        {/* Cards saved for subscriptions (only builds that carry the subscription storefront). */}
        {brandFeatureEnabled("subscriptions") ? <SavedCardsSection /> : null}
        {saved.status === "some" ? (
          <p className="mt-3 text-caption leading-relaxed text-sa-secondary">{t("payments.savedCards.checkoutNote")}</p>
        ) : null}

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {showNoCards ? (
            <div className="flex flex-col rounded-[8px] bg-white shadow-[0_1px_2px_rgba(36,31,27,0.04),0_10px_30px_rgba(36,31,27,0.06)] p-6">
              <span className="flex size-11 items-center justify-center rounded-full bg-section-soft text-terra" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="2.5" y="5" width="19" height="14" rx="2" />
                  <path d="M2.5 9.5h19M6 15h4" />
                </svg>
              </span>
              <p className="mt-4 text-body-sm font-semibold text-sa-primary">{t("payments.noCards")}</p>
              <p className="mt-1 flex-1 text-caption leading-relaxed text-sa-secondary">
                {t("payments.noCardsText")}
              </p>
              <span className="mt-4 inline-flex w-fit cursor-not-allowed items-center rounded-md border border-sa-border px-3.5 py-2 text-caption font-semibold text-sa-muted">
                {t("payments.addCardSoon")}
              </span>
            </div>
          ) : null}

        </div>
      </section>

    </AccountPageShell>
  );
}
