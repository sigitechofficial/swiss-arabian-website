"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import type { OfferListHeader as OfferHeader } from "../api/catalog.service";
import { OfferListNoIndex } from "./OfferListNoIndex";

/**
 * O5: the top of an offer's product list (`/products?offer=<code>`): what the offer is, in its own
 * words, and the way back to every fragrance. It is a filter of the shop, not a page of its own,
 * so search engines are asked not to index it (the canonical already points at /products).
 */
export function OfferListHeader({ offer, ended }: { offer: OfferHeader | null; ended: boolean }) {
  const copy = useShopCopy();
  // A live offer's title and short message are the listing's own banner (one heading); here only
  // what it is and the way back. An ended offer has no listing: its sentence is the page heading.
  return (
    <header className="mx-auto mt-6 mb-2 flex max-w-[var(--content-max,80rem)] flex-col gap-2 px-[var(--chrome-edge,1rem)]" data-offer-list={offer?.campaignCode ?? ""}>
      <OfferListNoIndex />
      {ended ? (
        <h1 className="m-0 font-[family-name:var(--font-display)] text-display leading-none font-medium tracking-[-0.03em] text-[var(--ink)]">
          {copy("catalog.offer.ended")}
        </h1>
      ) : offer?.badge ? (
        <p className="m-0 text-caption font-semibold tracking-[0.08em] text-copper uppercase">{offer.badge}</p>
      ) : null}
      <LocaleLink className="w-fit text-label font-semibold text-copper underline underline-offset-4" href="/products">
        {copy("browseAll")}
      </LocaleLink>
    </header>
  );
}
