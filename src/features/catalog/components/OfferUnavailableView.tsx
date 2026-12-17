"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { pageContainer } from "@/styles/siteChrome";
import { PromotionCampaignTile } from "@/features/promotions/components/PromotionOffers";
import type { OfferUnavailable } from "../api/catalog.service";
import { useOfferUnavailable } from "../hooks/useOfferUnavailable";
import { OfferListNoIndex } from "./OfferListNoIndex";

/**
 * Swiss Arabian's page for an offer whose products cannot be listed (O5): the reason with the
 * offer's name and end date, the way to every fragrance, and the offers running now as the
 * listing's own tiles. Inside the page frame like any listing, never a bare line under the menu.
 */
export function OfferUnavailableView({ unavailable }: { unavailable: OfferUnavailable | null }) {
  const t = useShopCopy();
  const view = useOfferUnavailable(unavailable);
  return (
    <section className={`${pageContainer} flex flex-col gap-8 pt-10 pb-16 max-[767px]:pt-6`}>
      <OfferListNoIndex />
      <header className="flex max-w-[44rem] flex-col gap-3">
        {unavailable?.publicTitle && !view.redirecting ? (
          <p className="m-0 text-caption font-semibold tracking-[0.08em] text-copper uppercase">{unavailable.publicTitle}</p>
        ) : null}
        <h1 className="m-0 [overflow-wrap:anywhere] font-[family-name:var(--font-display)] text-display leading-[1.05] font-medium tracking-[-0.03em] text-[var(--ink)]">
          {view.heading}
        </h1>
        {view.redirecting ? null : (
          <>
            <p className="m-0 text-body text-[var(--ink-2,#5b5148)]">{view.lead}</p>
            <LocaleLink
              className="mt-2 inline-flex min-h-11 w-fit items-center justify-center rounded-full bg-copper px-6 text-label font-semibold tracking-[0.04em] text-white uppercase no-underline hover:bg-copper-deep"
              href="/products"
            >
              {t("browseAll")}
            </LocaleLink>
          </>
        )}
      </header>
      {!view.redirecting && view.running.length > 0 ? (
        <div className="flex flex-col gap-4">
          <h2 className="m-0 font-[family-name:var(--font-display)] text-title leading-tight font-medium text-[var(--ink)]">
            {view.runningTitle}
          </h2>
          <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[768px]:grid-cols-2 min-[1100px]:grid-cols-3">
            {view.running.map((offer) => (
              <li key={offer.campaignCode} className="min-w-0">
                <PromotionCampaignTile offer={offer} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
