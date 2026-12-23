"use client";

import type { OfferListHeader as OfferHeader } from "../api/catalog.service";
import type { CatalogBanner } from "./ProductCatalogView";
import { OfferListNoIndex } from "./OfferListNoIndex";

/**
 * O5: an offer's product list (`/products?offer=<code>`) is a filter of the shop, not a page of its
 * own, so search engines are asked not to index it (the canonical already points at /products).
 * Marks the list with its offer for the page's own scripts and tests.
 */
export function OfferListHeader({ offer }: { offer: OfferHeader | null }) {
  return (
    <div hidden data-offer-list={offer?.campaignCode ?? ""}>
      <OfferListNoIndex />
    </div>
  );
}

/**
 * The listing's banner says the offer, in one place (Azure dev 2026-12-23: the badge and "Browse all
 * fragrances" sat in a separate strip above the breadcrumb, beside an empty half-banner): its
 * badge above the title, its short message, and the way back to every fragrance under it.
 */
export function offerListBanner(offer: OfferHeader, browseAllLabel: string): CatalogBanner {
  const same = (a: string | null | undefined, b: string | null | undefined) =>
    (a ?? "").trim().toLocaleLowerCase() === (b ?? "").trim().toLocaleLowerCase();
  return {
    title: offer.publicTitle,
    description: offer.shortMessage,
    // An offer named by its rule ("20% off" with no name of its own in the language) would say it twice.
    eyebrow: same(offer.badge, offer.publicTitle) ? null : offer.badge,
    action: { href: "/products", label: browseAllLabel },
  };
}
