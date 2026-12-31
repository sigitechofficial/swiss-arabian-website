"use client";

import { CheckoutStateShell } from "@/features/checkout/components/CheckoutStateShell";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { checkoutNote } from "@/styles/checkoutChrome";
import { surfaceCard, surfaceCardPad } from "@/styles/shopChrome";
import { useMarketReturnTerms } from "../hooks/useMarketReturnTerms";
import { ReturnsPolicyList } from "./ReturnsPolicySummary";

/**
 * `/return-terms`: the selected market's return, exchange and cancellation terms
 * today, generated from its after-sales settings so they always match what a
 * refund charges. Shown before purchase (linked from the bag and checkout).
 * An order keeps the terms frozen when it was placed (shown on the order page).
 */
export function ReturnTermsPageView() {
  const t = useShopCopy();
  const { market, policy } = useMarketReturnTerms();

  return (
    <CheckoutStateShell current={t("returnsPolicy.termsPage.title")}>
      <div className="mx-auto w-full max-w-2xl pb-10">
        <header className="mb-4 flex flex-col gap-1">
          <h1 className="m-0 text-title leading-7 font-light capitalize md:text-title-lg md:leading-8">{t("returnsPolicy.termsPage.title")}</h1>
          <p className={checkoutNote}>
            {t("returnsPolicy.termsPage.intro", { market })}
          </p>
        </header>
        <section
          aria-busy={policy.isLoading}
          // The shop's content card (white, rounded, soft shadow), as the bag and checkout summaries.
          className={`${surfaceCard} ${surfaceCardPad}`}
        >
          {policy.data ? (
            <ReturnsPolicyList policy={policy.data} />
          ) : policy.isError ? (
            <p role="alert" className="text-label text-sa-muted">
              {t("returnsPolicy.termsPage.loadFailed")}
            </p>
          ) : (
            <p className="text-label text-sa-muted">{t("returnsPolicy.loading")}</p>
          )}
        </section>
      </div>
    </CheckoutStateShell>
  );
}
